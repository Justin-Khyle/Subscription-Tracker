// The "known services" list. Picking one pre-fills the form so people do not have
// to look up the category or cancellation steps. Prices are deliberately not listed: they
// change, differ by plan, and a wrong default is worse than a blank box.

export interface Service {
  id: string;
  name: string;
  category: string;
  /** Where people sign in. The account page itself where its address is known, otherwise the site. */
  accountUrl?: string;
  /** Written only where we know the steps; the detail page has a general fallback. */
  cancelSteps?: string;
  /** The provider's own help page. Without one, the detail page offers a web search. */
  guideUrl?: string;
}

export const SERVICES: Service[] = [
  { id: 'netflix', name: 'Netflix', category: 'Entertainment', accountUrl: 'https://www.netflix.com/account', cancelSteps: 'Manage your membership in Netflix, choose Cancel, and finish the confirmation.', guideUrl: 'https://help.netflix.com/en/node/407' },
  { id: 'icloud', name: 'iCloud+', category: 'Storage', accountUrl: 'https://account.apple.com/account/manage/section/subscriptions', cancelSteps: 'Downgrade or cancel iCloud+ in your Apple device settings. Check your storage before reducing the plan.', guideUrl: 'https://support.apple.com/en-us/108318' },
  { id: 'notion', name: 'Notion', category: 'Productivity', accountUrl: 'https://www.notion.com/', cancelSteps: 'Use the workspace plan settings to downgrade. The official guide explains permissions and timing.', guideUrl: 'https://www.notion.com/help/upgrade-or-downgrade-your-plan' },
  { id: 'spotify', name: 'Spotify', category: 'Music', accountUrl: 'https://www.spotify.com/account', cancelSteps: 'Open Manage your plan in Spotify and choose Cancel subscription.', guideUrl: 'https://support.spotify.com/us/article/cancel-premium/' },
  { id: 'adobe', name: 'Adobe Photography', category: 'Creative', accountUrl: 'https://account.adobe.com/', cancelSteps: 'Open your Adobe account to manage your plan. Review the terms and any cancellation charges first.', guideUrl: 'https://helpx.adobe.com/account/individual/subscriptions-and-plans/renewals-and-cancellations/cancel-adobe-subscription.html' },
  { id: 'youtube', name: 'YouTube Premium', category: 'Entertainment', accountUrl: 'https://www.youtube.com/paid_memberships', cancelSteps: 'Follow YouTube’s cancellation or pause steps. If another provider bills you, manage it with that provider.', guideUrl: 'https://support.google.com/youtube/answer/6308278' },
  { id: 'figma', name: 'Figma', category: 'Productivity', accountUrl: 'https://www.figma.com/', cancelSteps: 'Use your team’s plan settings to downgrade. An admin may need to make this change.', guideUrl: 'https://help.figma.com/hc/en-us/articles/360046216313-Upgrade-or-downgrade-your-plan' },
  { id: 'google', name: 'Google One', category: 'Storage', accountUrl: 'https://one.google.com/', cancelSteps: 'Cancel in Google One’s membership settings, or with Apple if you subscribed through the App Store.', guideUrl: 'https://support.google.com/googleone/answer/9056360?hl=en' },
  { id: 'canva', name: 'Canva', category: 'Creative', accountUrl: 'https://www.canva.com/', cancelSteps: 'Open Canva Settings → Billing → Cancel plan, then finish the confirmation.', guideUrl: 'https://www.canva.com/help/cancel-canva-plan/' },
  { id: 'hulu', name: 'Hulu', category: 'Entertainment', accountUrl: 'https://www.hulu.com/account', guideUrl: 'https://help.hulu.com/article/hulu-cancel-hulu-subscription' },
  { id: 'disney', name: 'Disney+', category: 'Entertainment', accountUrl: 'https://www.disneyplus.com/account' },
  { id: 'hbomax', name: 'HBO Max', category: 'Entertainment', accountUrl: 'https://www.hbomax.com/', guideUrl: 'https://help.hbomax.com/manage-subscription' },
  { id: 'prime', name: 'Amazon Prime', category: 'Shopping', accountUrl: 'https://www.amazon.com/gp/primecentral', guideUrl: 'https://www.amazon.com/gp/help/customer/display.html?nodeId=GTJQ7QZY7QL2HK4Y' },
  { id: 'paramountplus', name: 'Paramount+', category: 'Entertainment', accountUrl: 'https://www.paramountplus.com/account/' },
  { id: 'peacock', name: 'Peacock', category: 'Entertainment', accountUrl: 'https://www.peacocktv.com/' },
  { id: 'crunchyroll', name: 'Crunchyroll', category: 'Entertainment', accountUrl: 'https://www.crunchyroll.com/', guideUrl: 'https://help.crunchyroll.com/hc/en-us/articles/46070271612820-How-can-I-cancel-my-Premium-Membership' },
  { id: 'appletv', name: 'Apple TV', category: 'Entertainment', accountUrl: 'https://account.apple.com/account/manage/section/subscriptions', guideUrl: 'https://support.apple.com/en-us/118428' },
  { id: 'applemusic', name: 'Apple Music', category: 'Music', accountUrl: 'https://account.apple.com/account/manage/section/subscriptions', guideUrl: 'https://support.apple.com/en-us/118428' },
  { id: 'youtubemusic', name: 'YouTube Music', category: 'Music', accountUrl: 'https://www.youtube.com/paid_memberships' },
  { id: 'audible', name: 'Audible', category: 'Entertainment', accountUrl: 'https://www.audible.com/' },
  { id: 'twitch', name: 'Twitch', category: 'Entertainment', accountUrl: 'https://www.twitch.tv/subscriptions' },
  { id: 'chatgpt', name: 'ChatGPT', category: 'Productivity', accountUrl: 'https://chatgpt.com/', guideUrl: 'https://help.openai.com/en/articles/7232927-how-do-i-cancel-my-chatgpt-plus-subscription' },
  { id: 'claude', name: 'Claude', category: 'Productivity', accountUrl: 'https://claude.ai/', guideUrl: 'https://support.claude.com/en/articles/8325617-cancel-your-pro-max-or-ultra-subscription' },
  { id: 'perplexity', name: 'Perplexity', category: 'Productivity', accountUrl: 'https://www.perplexity.ai/' },
  { id: 'githubcopilot', name: 'GitHub Copilot', category: 'Productivity', accountUrl: 'https://github.com/settings/billing' },
  { id: 'microsoft365', name: 'Microsoft 365', category: 'Productivity', accountUrl: 'https://account.microsoft.com/services', guideUrl: 'https://support.microsoft.com/en-us/accounts-billing/subscriptions/cancel-a-microsoft-365-subscription' },
  { id: 'dropbox', name: 'Dropbox', category: 'Storage', accountUrl: 'https://www.dropbox.com/account' },
  { id: 'duolingo', name: 'Duolingo', category: 'Education', accountUrl: 'https://www.duolingo.com/' },
  { id: 'playstation', name: 'PlayStation Plus', category: 'Gaming', accountUrl: 'https://www.playstation.com/', guideUrl: 'https://www.playstation.com/en-us/support/subscriptions/cancel-playstation-plus/' },
  { id: 'gamepass', name: 'Xbox Game Pass', category: 'Gaming', accountUrl: 'https://account.microsoft.com/services', guideUrl: 'https://support.microsoft.com/en-us/accounts-billing/subscriptions/cancel-your-microsoft-subscription' },
  { id: 'discord', name: 'Discord Nitro', category: 'Gaming', accountUrl: 'https://discord.com/app', guideUrl: 'https://support.discord.com/hc/en-us/articles/19580873036695-How-to-Cancel-your-Nitro-Subscription' },
  { id: 'doordash', name: 'DoorDash DashPass', category: 'Food & delivery', accountUrl: 'https://www.doordash.com/', guideUrl: 'https://help.doordash.com/en-us/consumers/article/how-do-i-cancel-my-dashpass-subscription' },
  { id: 'uber', name: 'Uber One', category: 'Food & delivery', accountUrl: 'https://www.uber.com/' },
  { id: 'strava', name: 'Strava', category: 'Health & fitness', accountUrl: 'https://www.strava.com/' },
  { id: 'newyorktimes', name: 'New York Times', category: 'News', accountUrl: 'https://www.nytimes.com/' },
  { id: 'patreon', name: 'Patreon', category: 'Other', accountUrl: 'https://www.patreon.com/' },
  { id: 'suno', name: 'Suno', category: 'Music', accountUrl: 'https://suno.com/account' },
  { id: 'capcut', name: 'CapCut', category: 'Creative', accountUrl: 'https://www.capcut.com/login' },
  { id: 'insta360', name: 'Insta360', category: 'Storage', accountUrl: 'https://www.insta360.com/' },
  { id: 'alltrails', name: 'AllTrails', category: 'Health & fitness', accountUrl: 'https://www.alltrails.com/' },
  { id: 'fieldy', name: 'Fieldy', category: 'Productivity', accountUrl: 'https://www.fieldy.ai/' },
  { id: 'magiclight', name: 'Magiclight.AI', category: 'Creative', accountUrl: 'https://magiclight.ai/' },
  { id: 'toonbee', name: 'ToonBee.AI', category: 'Creative', accountUrl: 'https://toonbee.ai/' },
  { id: 'artistly', name: 'Artistly', category: 'Creative', accountUrl: 'https://app.artistly.ai/' },
  { id: 'videoexpress', name: 'VideoExpress.AI', category: 'Creative', accountUrl: 'https://app.videoexpress.ai/login' },
  { id: 'gentube', name: 'Gentube', category: 'Creative', accountUrl: 'https://www.gentube.app/' },
  { id: 'cantina', name: 'Cantina', category: 'Entertainment', accountUrl: 'https://www.cantina.com/' },
];

export const CATEGORIES = ['Entertainment', 'Music', 'Gaming', 'Productivity', 'Creative', 'Storage', 'Education', 'Health & fitness', 'News', 'Shopping', 'Food & delivery', 'Bills & utilities', 'Other'];

/** Also matches a plan of the service, so "Canva Pro" gets Canva's logo and cancel steps. */
export function serviceFor(name: string) {
  const text = name.trim().toLowerCase();
  return SERVICES.find((s) => s.name.toLowerCase() === text)
    ?? SERVICES.find((s) => new RegExp(`^${s.name.toLowerCase().replace(/[^a-z0-9 ]/g, '\\$&')} (pro|plus|premium|family|student|basic|standard|max|business|teams?|unlimited|essential|moments)\\b`).test(text));
}

/** A web address safe to use as a link, or null. "suno.com/account" gets https:// added. */
export function webAddress(text: unknown): string | null {
  if (typeof text !== 'string' || !text.trim() || text.length > 300) return null;
  const typed = text.trim();
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(typed) ? typed : `https://${typed}`);
    const ok = ['https:', 'http:'].includes(url.protocol) && url.hostname.includes('.') && !url.username && !url.password;
    return ok ? url.href : null;
  } catch {
    return null;
  }
}

/** Where a plan's account button goes: the saved link first, then the known site. */
export const accountLink = (s: { name: string; site?: string }) => webAddress(s.site) ?? serviceFor(s.name)?.accountUrl ?? null;
export const siteName = (url: string) => new URL(url).hostname.replace(/^www\./, '');
