// The "known services" list. Picking one pre-fills the form so people do not have
// to look up the category or cancellation steps. Prices are deliberately not listed: they
// change, differ by plan, and a wrong default is worse than a blank box.

export interface Service {
  id: string;
  name: string;
  category: string;
  /** Written only where we know the steps; the detail page has a general fallback. */
  cancelSteps?: string;
  /** The provider's own help page. Without one, the detail page offers a web search. */
  guideUrl?: string;
}

export const SERVICES: Service[] = [
  { id: 'netflix', name: 'Netflix', category: 'Entertainment', cancelSteps: 'Manage your membership in Netflix, choose Cancel, and finish the confirmation.', guideUrl: 'https://help.netflix.com/en/node/407' },
  { id: 'icloud', name: 'iCloud+', category: 'Storage', cancelSteps: 'Downgrade or cancel iCloud+ in your Apple device settings. Check your storage before reducing the plan.', guideUrl: 'https://support.apple.com/en-us/108318' },
  { id: 'notion', name: 'Notion', category: 'Productivity', cancelSteps: 'Use the workspace plan settings to downgrade. The official guide explains permissions and timing.', guideUrl: 'https://www.notion.com/help/upgrade-or-downgrade-your-plan' },
  { id: 'spotify', name: 'Spotify', category: 'Music', cancelSteps: 'Open Manage your plan in Spotify and choose Cancel subscription.', guideUrl: 'https://support.spotify.com/us/article/cancel-premium/' },
  { id: 'adobe', name: 'Adobe Photography', category: 'Creative', cancelSteps: 'Open your Adobe account to manage your plan. Review the terms and any cancellation charges first.', guideUrl: 'https://helpx.adobe.com/account/individual/subscriptions-and-plans/renewals-and-cancellations/cancel-adobe-subscription.html' },
  { id: 'youtube', name: 'YouTube Premium', category: 'Entertainment', cancelSteps: 'Follow YouTube’s cancellation or pause steps. If another provider bills you, manage it with that provider.', guideUrl: 'https://support.google.com/youtube/answer/6308278' },
  { id: 'figma', name: 'Figma', category: 'Productivity', cancelSteps: 'Use your team’s plan settings to downgrade. An admin may need to make this change.', guideUrl: 'https://help.figma.com/hc/en-us/articles/360046216313-Upgrade-or-downgrade-your-plan' },
  { id: 'google', name: 'Google One', category: 'Storage', cancelSteps: 'Cancel in Google One’s membership settings, or with Apple if you subscribed through the App Store.', guideUrl: 'https://support.google.com/googleone/answer/9056360?hl=en' },
  { id: 'canva', name: 'Canva', category: 'Creative', cancelSteps: 'Open Canva Settings → Billing → Cancel plan, then finish the confirmation.', guideUrl: 'https://www.canva.com/help/cancel-canva-plan/' },
  { id: 'hulu', name: 'Hulu', category: 'Entertainment', guideUrl: 'https://help.hulu.com/article/hulu-cancel-hulu-subscription' },
  { id: 'disney', name: 'Disney+', category: 'Entertainment' },
  { id: 'hbomax', name: 'HBO Max', category: 'Entertainment', guideUrl: 'https://help.hbomax.com/manage-subscription' },
  { id: 'prime', name: 'Amazon Prime', category: 'Shopping', guideUrl: 'https://www.amazon.com/gp/help/customer/display.html?nodeId=GTJQ7QZY7QL2HK4Y' },
  { id: 'paramountplus', name: 'Paramount+', category: 'Entertainment' },
  { id: 'peacock', name: 'Peacock', category: 'Entertainment' },
  { id: 'crunchyroll', name: 'Crunchyroll', category: 'Entertainment', guideUrl: 'https://help.crunchyroll.com/hc/en-us/articles/46070271612820-How-can-I-cancel-my-Premium-Membership' },
  { id: 'appletv', name: 'Apple TV', category: 'Entertainment', guideUrl: 'https://support.apple.com/en-us/118428' },
  { id: 'applemusic', name: 'Apple Music', category: 'Music', guideUrl: 'https://support.apple.com/en-us/118428' },
  { id: 'youtubemusic', name: 'YouTube Music', category: 'Music' },
  { id: 'audible', name: 'Audible', category: 'Entertainment' },
  { id: 'twitch', name: 'Twitch', category: 'Entertainment' },
  { id: 'chatgpt', name: 'ChatGPT', category: 'Productivity', guideUrl: 'https://help.openai.com/en/articles/7232927-how-do-i-cancel-my-chatgpt-plus-subscription' },
  { id: 'claude', name: 'Claude', category: 'Productivity', guideUrl: 'https://support.claude.com/en/articles/8325617-cancel-your-pro-max-or-ultra-subscription' },
  { id: 'perplexity', name: 'Perplexity', category: 'Productivity' },
  { id: 'githubcopilot', name: 'GitHub Copilot', category: 'Productivity' },
  { id: 'microsoft365', name: 'Microsoft 365', category: 'Productivity', guideUrl: 'https://support.microsoft.com/en-us/accounts-billing/subscriptions/cancel-a-microsoft-365-subscription' },
  { id: 'dropbox', name: 'Dropbox', category: 'Storage' },
  { id: 'duolingo', name: 'Duolingo', category: 'Education' },
  { id: 'playstation', name: 'PlayStation Plus', category: 'Gaming', guideUrl: 'https://www.playstation.com/en-us/support/subscriptions/cancel-playstation-plus/' },
  { id: 'gamepass', name: 'Xbox Game Pass', category: 'Gaming', guideUrl: 'https://support.microsoft.com/en-us/accounts-billing/subscriptions/cancel-your-microsoft-subscription' },
  { id: 'discord', name: 'Discord Nitro', category: 'Gaming', guideUrl: 'https://support.discord.com/hc/en-us/articles/19580873036695-How-to-Cancel-your-Nitro-Subscription' },
  { id: 'doordash', name: 'DoorDash DashPass', category: 'Food & delivery', guideUrl: 'https://help.doordash.com/en-us/consumers/article/how-do-i-cancel-my-dashpass-subscription' },
  { id: 'uber', name: 'Uber One', category: 'Food & delivery' },
  { id: 'strava', name: 'Strava', category: 'Health & fitness' },
  { id: 'newyorktimes', name: 'New York Times', category: 'News' },
  { id: 'patreon', name: 'Patreon', category: 'Other' },
];

export const CATEGORIES = ['Entertainment', 'Music', 'Gaming', 'Productivity', 'Creative', 'Storage', 'Education', 'Health & fitness', 'News', 'Shopping', 'Food & delivery', 'Bills & utilities', 'Other'];

/** Also matches a plan of the service, so "Canva Pro" gets Canva's logo and cancel steps. */
export function serviceFor(name: string) {
  const text = name.trim().toLowerCase();
  return SERVICES.find((s) => s.name.toLowerCase() === text)
    ?? SERVICES.find((s) => new RegExp(`^${s.name.toLowerCase().replace(/[^a-z0-9 ]/g, '\\$&')} (pro|plus|premium|family|student|basic|standard|max|business|teams?)\\b`).test(text));
}
