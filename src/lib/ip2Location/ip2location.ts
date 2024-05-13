import { IP2Location } from 'ip2location-nodejs';
import path from 'path';

export default class Ip2locationLib {
  /**
   * This function takes an IP address as input and returns the corresponding country code using the IP2Location library.
   * @param {string} [ip] - The `ip` parameter is a string that represents an IP address. It is an optional parameter, which means that it can
   * be null or undefined. If it is null, the function will return 'INVALID_COUNTRY'.
   * @returns a string that represents the country code of the location associated with the given IP address. If the IP address is null, the
   * function returns 'INVALID_COUNTRY'.
   */
  public getCountryFromIp(ip: string | undefined | null): string {
    if (!ip) {
      throw new Error('IP format is not correct ');
    }
    const ip2location = new IP2Location();

    const ip2locationPath = path.join(__dirname, '../../', 'bin', `ip2location.bin`);

    ip2location.open(ip2locationPath);
    let country = ip2location.getCountryShort(ip);
    ip2location.close();

    if (country.length < 2) {
      country = 'BR';
    }
    return country;
  }
}
