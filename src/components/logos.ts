// Which artwork sits on which tile. Kept out of src/domain so the rules there stay
// free of image files. The marks belong to their companies; see the README.
import adobe from '../assets/logos/adobe.svg';
import canva from '../assets/logos/canva.svg';
import figma from '../assets/logos/figma.svg';
import google from '../assets/logos/google.svg';
import icloud from '../assets/logos/icloud.svg';
import netflix from '../assets/logos/netflix.svg';
import notion from '../assets/logos/notion.svg';
import spotify from '../assets/logos/spotify.svg';
import hbomax from '../assets/logos/hbomax.svg';
import applemusic from '../assets/logos/applemusic.svg';
import appletv from '../assets/logos/appletv.svg';
import claude from '../assets/logos/claude.svg';
import playstation from '../assets/logos/playstation.svg';
import crunchyroll from '../assets/logos/crunchyroll.svg';
import paramountplus from '../assets/logos/paramountplus.svg';
import discord from '../assets/logos/discord.svg';
import githubcopilot from '../assets/logos/githubcopilot.svg';
import dropbox from '../assets/logos/dropbox.svg';
import doordash from '../assets/logos/doordash.svg';
import uber from '../assets/logos/uber.svg';
import duolingo from '../assets/logos/duolingo.svg';
import audible from '../assets/logos/audible.svg';
import newyorktimes from '../assets/logos/newyorktimes.svg';
import twitch from '../assets/logos/twitch.svg';
import patreon from '../assets/logos/patreon.svg';
import youtubemusic from '../assets/logos/youtubemusic.svg';
import strava from '../assets/logos/strava.svg';
import perplexity from '../assets/logos/perplexity.svg';
import youtube from '../assets/logos/youtube.svg';

/** Keyed by the catalog's service id. `background` is chosen so each mark stays legible. */
export const LOGOS: Record<string, { src: string; background: string }> = {
  netflix: { src: netflix, background: '#000000' },
  icloud: { src: icloud, background: '#3693f3' },
  notion: { src: notion, background: '#ffffff' },
  spotify: { src: spotify, background: '#000000' },
  adobe: { src: adobe, background: '#ffffff' },
  youtube: { src: youtube, background: '#ffffff' },
  figma: { src: figma, background: '#1e1e1e' },
  google: { src: google, background: '#ffffff' },
  canva: { src: canva, background: '#ffffff' },
  hbomax: { src: hbomax, background: '#ffffff' },
  applemusic: { src: applemusic, background: '#ffffff' },
  appletv: { src: appletv, background: '#ffffff' },
  claude: { src: claude, background: '#ffffff' },
  playstation: { src: playstation, background: '#ffffff' },
  crunchyroll: { src: crunchyroll, background: '#ffffff' },
  paramountplus: { src: paramountplus, background: '#ffffff' },
  discord: { src: discord, background: '#ffffff' },
  githubcopilot: { src: githubcopilot, background: '#ffffff' },
  dropbox: { src: dropbox, background: '#ffffff' },
  doordash: { src: doordash, background: '#ffffff' },
  uber: { src: uber, background: '#ffffff' },
  duolingo: { src: duolingo, background: '#ffffff' },
  audible: { src: audible, background: '#ffffff' },
  newyorktimes: { src: newyorktimes, background: '#ffffff' },
  twitch: { src: twitch, background: '#ffffff' },
  patreon: { src: patreon, background: '#ffffff' },
  youtubemusic: { src: youtubemusic, background: '#ffffff' },
  strava: { src: strava, background: '#ffffff' },
  perplexity: { src: perplexity, background: '#ffffff' },
};
