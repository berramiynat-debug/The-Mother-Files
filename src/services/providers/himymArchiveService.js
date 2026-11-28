import { namesMatch, protectedName } from '../normalizers/records.js';
import { tvmazeService } from './tvmazeService.js';

export const himymArchiveService = {
  async evidence() {
    const [cast, episodes, seasons] = await Promise.all([tvmazeService.characters(), tvmazeService.episodes(), tvmazeService.seasons()]);
    const characters = cast.filter(({ name }) => !protectedName(name) && !/mother|narrator/i.test(name));
    if (!characters.length) return [];
    return seasons.flatMap((season) => {
      const episode = episodes.find((row) => row.season === season.number && row.number === 1);
      const character = characters[(season.number - 1) % characters.length];
      return episode && character ? [{ season, episode, character }] : [];
    });
  },
  identify(identities, name) {
    return identities.find((row) => namesMatch(row.name.split(' (')[0], name));
  },
};
