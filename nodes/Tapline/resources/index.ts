import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import type { TaplineEndpoint } from '../types';
import { accountEndpoints, accountProperties } from './account';
import { airbnbEndpoints, airbnbProperties } from './airbnb';
import { bingEndpoints, bingProperties } from './bing';
import { braveSearchEndpoints, braveSearchProperties } from './braveSearch';
import { chatgptEndpoints, chatgptProperties } from './chatgpt';
import { duckduckgoEndpoints, duckduckgoProperties } from './duckduckgo';
import { expediaEndpoints, expediaProperties } from './expedia';
import { facebookEndpoints, facebookProperties } from './facebook';
import { facebookAdLibraryEndpoints, facebookAdLibraryProperties } from './facebookAdLibrary';
import { facebookMarketplaceEndpoints, facebookMarketplaceProperties } from './facebookMarketplace';
import { geminiEndpoints, geminiProperties } from './gemini';
import { googleMapsEndpoints, googleMapsProperties } from './googleMaps';
import { googleNewsEndpoints, googleNewsProperties } from './googleNews';
import { googlePlayEndpoints, googlePlayProperties } from './googlePlay';
import { googleTrendsEndpoints, googleTrendsProperties } from './googleTrends';
import { indeedEndpoints, indeedProperties } from './indeed';
import { instagramEndpoints, instagramProperties } from './instagram';
import { linkedinEndpoints, linkedinProperties } from './linkedin';
import { pinterestEndpoints, pinterestProperties } from './pinterest';
import { shopifyEndpoints, shopifyProperties } from './shopify';
import { spotifyEndpoints, spotifyProperties } from './spotify';
import { threadsEndpoints, threadsProperties } from './threads';
import { tiktokEndpoints, tiktokProperties } from './tiktok';
import { xTwitterEndpoints, xTwitterProperties } from './xTwitter';
import { youtubeEndpoints, youtubeProperties } from './youtube';
import { zillowEndpoints, zillowProperties } from './zillow';

export const resourceOptions: INodePropertyOptions[] = [
	{ name: 'Account', value: 'account' },
	{ name: 'Airbnb', value: 'airbnb' },
	{ name: 'Any Endpoint', value: 'anyEndpoint' },
	{ name: 'Bing', value: 'bing' },
	{ name: 'Brave Search', value: 'braveSearch' },
	{ name: 'ChatGPT', value: 'chatgpt' },
	{ name: 'DuckDuckGo', value: 'duckduckgo' },
	{ name: 'Expedia', value: 'expedia' },
	{ name: 'Facebook', value: 'facebook' },
	{ name: 'Facebook Ad Library', value: 'facebookAdLibrary' },
	{ name: 'Facebook Marketplace', value: 'facebookMarketplace' },
	{ name: 'Gemini', value: 'gemini' },
	{ name: 'Google Maps', value: 'googleMaps' },
	{ name: 'Google News', value: 'googleNews' },
	{ name: 'Google Play', value: 'googlePlay' },
	{ name: 'Google Trends', value: 'googleTrends' },
	{ name: 'Indeed', value: 'indeed' },
	{ name: 'Instagram', value: 'instagram' },
	{ name: 'LinkedIn', value: 'linkedin' },
	{ name: 'Pinterest', value: 'pinterest' },
	{ name: 'Shopify', value: 'shopify' },
	{ name: 'Spotify', value: 'spotify' },
	{ name: 'Threads', value: 'threads' },
	{ name: 'TikTok', value: 'tiktok' },
	{ name: 'X (Twitter)', value: 'xTwitter' },
	{ name: 'YouTube', value: 'youtube' },
	{ name: 'Zillow', value: 'zillow' },
];

export const resourceProperties: INodeProperties[] = [
	...accountProperties,
	...airbnbProperties,
	...bingProperties,
	...braveSearchProperties,
	...chatgptProperties,
	...duckduckgoProperties,
	...expediaProperties,
	...facebookProperties,
	...facebookAdLibraryProperties,
	...facebookMarketplaceProperties,
	...geminiProperties,
	...googleMapsProperties,
	...googleNewsProperties,
	...googlePlayProperties,
	...googleTrendsProperties,
	...indeedProperties,
	...instagramProperties,
	...linkedinProperties,
	...pinterestProperties,
	...shopifyProperties,
	...spotifyProperties,
	...threadsProperties,
	...tiktokProperties,
	...xTwitterProperties,
	...youtubeProperties,
	...zillowProperties,
];

export const endpoints: Record<string, Record<string, TaplineEndpoint>> = {
	account: accountEndpoints,
	airbnb: airbnbEndpoints,
	bing: bingEndpoints,
	braveSearch: braveSearchEndpoints,
	chatgpt: chatgptEndpoints,
	duckduckgo: duckduckgoEndpoints,
	expedia: expediaEndpoints,
	facebook: facebookEndpoints,
	facebookAdLibrary: facebookAdLibraryEndpoints,
	facebookMarketplace: facebookMarketplaceEndpoints,
	gemini: geminiEndpoints,
	googleMaps: googleMapsEndpoints,
	googleNews: googleNewsEndpoints,
	googlePlay: googlePlayEndpoints,
	googleTrends: googleTrendsEndpoints,
	indeed: indeedEndpoints,
	instagram: instagramEndpoints,
	linkedin: linkedinEndpoints,
	pinterest: pinterestEndpoints,
	shopify: shopifyEndpoints,
	spotify: spotifyEndpoints,
	threads: threadsEndpoints,
	tiktok: tiktokEndpoints,
	xTwitter: xTwitterEndpoints,
	youtube: youtubeEndpoints,
	zillow: zillowEndpoints,
};
