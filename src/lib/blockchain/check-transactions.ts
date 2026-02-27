import config from '@bsgg/config';
import { ethers } from 'ethers';
import TronWeb from 'tronweb';

import { BlockChainNetwork, ERC20_ABI, RPC_URLS, TRC20_ABI } from './blockchain.constants';
import { Mode } from './blockchain.types';

export default class CheckTransactions {
  private getRpcUrl = (network: BlockChainNetwork, mode: Mode): string => {
    return RPC_URLS[network][mode];
  };

  public async isContractAddress(
    address: string,
    provider: ethers.providers.JsonRpcProvider,
  ): Promise<boolean> {
    try {
      const code = await provider.getCode(address);
      return code !== '0x';
    } catch (error) {
      console.error(`Error checking if address is a contract: ${(error as Error).message}`);
      return false;
    }
  }

  // Check Transaction

  /**
   * The function `checkTRXTransactionExistence` checks the existence of a TRX transaction and retrieves the transaction
   * amount and whether the transaction address matches the expected address.
   * @param {string} txHash - The `txHash` parameter is the hash of the transaction you want to check for existence.
   * @param {string} expectedAddress - The `expectedAddress` parameter is the address that you expect to receive the
   * transaction.
   * @param {string} rpcUrl - The `rpcUrl` parameter is the URL of the TRON blockchain node that you want to connect to. It
   * is used to initialize the `TronWeb` instance.
   * @returns an object with two properties: "isAddressMatched" and "transactionAmount".
   */
  private async checkTRXTransactionExistence(
    txHash: string,
    expectedAddress: string,
    rpcUrl: string,
  ): Promise<{
    isAddressMatched: boolean;
    transactionAmount: number;
  }> {
    const tronWeb = new TronWeb({
      fullHost: rpcUrl,
      privateKey: config.get('blockchain.trx.privateKey'),
    });

    let isAddressMatched = false;
    let transactionAmount = 0;

    try {
      const txInfo = await tronWeb.trx.getTransactionInfo(txHash);
      if (!txInfo) return { isAddressMatched: false, transactionAmount: 0 };

      const isTokenTransfer = txInfo?.contract_address;
      if (isTokenTransfer) {
        const contract = await tronWeb.contract(TRC20_ABI, txInfo.contract_address);
        const decimal = await contract.decimals().call();

        const logs = txInfo.log || [];
        const transferEventHash = tronWeb.sha3('Transfer(address,address,uint256)').slice(2);
        const transferEventLog = logs.find((log) => log.topics[0] === transferEventHash);

        if (transferEventLog) {
          const to = tronWeb.address.fromHex('41' + transferEventLog.topics[2].slice(24));
          const bigNumberAmount = tronWeb.toBigNumber('0x' + transferEventLog.data);
          transactionAmount = bigNumberAmount.dividedBy(10 ** decimal).toNumber();

          isAddressMatched = to === expectedAddress;
        }
      } else {
        const rawTx = await tronWeb.trx.getTransaction(txHash);
        const toAddressHex = rawTx.raw_data.contract[0].parameter.value.to_address;
        const to = tronWeb.address.fromHex(toAddressHex);
        transactionAmount = rawTx.raw_data.contract[0].parameter.value.amount / 1_000_000; // Convert from Sun to TRX

        isAddressMatched = to === expectedAddress;
      }
    } catch (e) {
      console.error('Error while checking TRX transaction existence:', e);
      throw new Error('Failed to verify transaction. Please try again later.');
    }

    return { isAddressMatched, transactionAmount };
  }

  /**
   * The function `checkETHTransactionExistence` checks the existence of an Ethereum transaction, verifies if the
   * transaction is a token transfer or a regular ETH transfer, and returns the matched address and transaction amount.
   * @param {string} txHash - The `txHash` parameter is the hash of the Ethereum transaction that you want to check for
   * existence.
   * @param {string} expectedAddress - The `expectedAddress` parameter is the address that you expect the transaction to be
   * sent to.
   * @param {string} rpcUrl - The `rpcUrl` parameter is the URL of the Ethereum JSON-RPC endpoint. It is used to connect to
   * the Ethereum network and retrieve transaction information.
   * @returns an object with two properties: "isAddressMatched" and "transactionAmount".
   */
  private async checkETHTransactionExistence(
    txHash: string,
    expectedAddress: string,
    rpcUrl: string,
  ): Promise<{
    isAddressMatched: boolean;
    transactionAmount: number;
  }> {
    const provider = new ethers.providers.JsonRpcProvider(rpcUrl);

    let ethTx: ethers.providers.TransactionReceipt;
    try {
      ethTx = await provider.getTransactionReceipt(txHash);
    } catch (error) {
      console.error('Error fetching transaction receipt:', error);
      throw new Error('Failed to fetch transaction receipt.');
    }

    if (!ethTx) return { isAddressMatched: false, transactionAmount: 0 };

    let isAddressMatched = false;
    let transactionAmount: number;

    try {
      const isTokenTransfer = await this.isContractAddress(ethTx.to, provider);
      if (isTokenTransfer) {
        const contract = new ethers.Contract(ethTx.to, ERC20_ABI, provider);
        const decimal = await contract.decimals();

        const parsedLog = contract.interface.parseLog(ethTx.logs[0]);

        const {
          args: [, to, amount],
        } = parsedLog;

        isAddressMatched = to === expectedAddress;
        transactionAmount = Number(amount) / 10 ** decimal;
      } else {
        const tx = await provider.getTransaction(txHash);
        isAddressMatched = tx.to === expectedAddress;
        transactionAmount = Number(ethers.utils.formatEther(tx.value));
      }
    } catch (error) {
      console.error('Error while processing transaction data:', error);
      throw new Error('Failed to process transaction data.');
    }

    return { isAddressMatched, transactionAmount };
  }

  /**
   * The function `checkTransactionExistence` checks if a transaction exists on a given network with a specific transaction
   * hash, expected address, and expected amount, with an optional tolerance for the amount.
   * @param {BlockChainNetwork} network - The `network` parameter is an enum that represents the network type. It can have
   * one of the following values:
   * @param {string} txHash - The `txHash` parameter is a string that represents the transaction hash of the transaction
   * you want to check for existence. This hash uniquely identifies a transaction on the blockchain network.
   * @param {string} expectedAddress - The `expectedAddress` parameter is the address that you expect the transaction to be
   * sent to.
   * @param {number} expectedAmount - The `expectedAmount` parameter is the amount of the transaction that you expect to
   * find. It is of type `number`.
   * @param {Mode} [mode=mainnet] - The `mode` parameter is an optional parameter that specifies the network mode. It has a
   * default value of `'mainnet'`. This parameter is used to determine the RPC URL for fetching transaction data.
   * @param [tolerance=0.02] - The `tolerance` parameter is used to specify the acceptable percentage difference between
   * the expected amount and the actual transaction amount. It is expressed as a decimal value, where 0.02 represents a 2%
   * tolerance.
   * @returns a Promise that resolves to a boolean value.
   */
  public async checkTransactionExistence(
    network: BlockChainNetwork,
    txHash: string,
    expectedAddress: string,
    expectedAmount: number,
    mode: Mode = 'mainnet',
    tolerance = 0.02, // Default 2% tolerance
  ): Promise<boolean> {
    let transactionData: {
      isAddressMatched: boolean;
      transactionAmount: number;
    };
    const rpcUrl = this.getRpcUrl(network, mode);

    try {
      switch (network) {
        case BlockChainNetwork.trx:
          transactionData = await this.checkTRXTransactionExistence(
            txHash,
            expectedAddress,
            rpcUrl,
          );
          break;
        case BlockChainNetwork.eth:
        case BlockChainNetwork.bsc:
          transactionData = await this.checkETHTransactionExistence(
            txHash,
            expectedAddress,
            rpcUrl,
          );
          break;
        default:
          console.error('Unsupported network type');
          return false;
      }

      const isAmountMatched =
        transactionData.transactionAmount >= (1 - tolerance) * expectedAmount &&
        transactionData.transactionAmount <= (1 + tolerance) * expectedAmount;

      return transactionData.isAddressMatched && isAmountMatched;
    } catch (error) {
      console.error(
        `Error fetching transaction from ${network.toUpperCase()}: ${(error as Error).message}`,
      );
      return false;
    }
  }
}
