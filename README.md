# n8n-nodes-tapline

This is an n8n community node for [Tapline](https://tapline.sh). Tapline is one API for public web data.

It has 25 data sources. Use it to get:

- **Web search:** Bing, Brave Search, DuckDuckGo
- **News and trends:** Google News, Google Trends
- **AI answers with sources:** ChatGPT, Gemini
- **Places and leads:** Google Maps
- **Jobs and companies:** Indeed, LinkedIn
- **Homes and travel:** Zillow, Airbnb, Expedia
- **Ads:** Facebook Ad Library, LinkedIn ads
- **Shops and apps:** Shopify stores, Facebook Marketplace, Google Play
- **Social, video and music:** YouTube, Instagram, TikTok, X, Facebook, Threads, Pinterest, Spotify

You need one Tapline account. You do not need an account on the other sites.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Usage](#usage) · [Example workflows](#example-workflows) · [Compatibility](#compatibility) · [Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n documentation. The package name is `n8n-nodes-tapline`.

## Credentials

**Sign in (recommended):** choose **Connect to Tapline** in the node, then sign in or [sign up](https://tapline.sh/sign-up). A free account includes 100 credits and needs no card. n8n renews the sign-in for you.

**API key:** choose **setup manually**, then:

1. Create an API key in the [dashboard](https://tapline.sh/dashboard?tab=api-keys).
2. Paste the key in a **Tapline API** credential. n8n tests the key when you save it.

## Operations

| Resource | Operations |
| --- | --- |
| Any Endpoint | Send Request |
| Account | Get Credit Balance |
| Airbnb | Get Availability Calendar, Get Listing, Get Listing Price, Get Listing Reviews, Search Listings, Search Locations |
| Bing | Get Copilot Answer, Search Images, Search News, Search Web |
| Brave Search | Get AI Answer, Search News, Search Web, Search Web with Page Content |
| ChatGPT | Get Answer with Sources |
| DuckDuckGo | Search News, Search Web |
| Expedia | Get Hotel, Get Hotel Reviews, Search Flights, Search Hotels, Search Locations |
| Facebook | Get Comments, Get Group Posts, Get Page by URL, Get Page Posts, Get Post, Search Events |
| Facebook Ad Library | Get Ad, Get Advertiser, Search Ads, Search Advertisers |
| Facebook Marketplace | Get Listing, Search Listings, Search Locations |
| Gemini | Get Answer with Sources |
| Google Maps | Get Place, Get Place Photos, Get Place Reviews, Search Places, Search Places with Contacts |
| Google News | Get Top Headlines, Search Articles |
| Google Play | Get App, Get App Reviews, Search Apps |
| Google Trends | Get Interest by Region, Get Interest over Time, Get Related Queries, Get Trending Searches |
| Indeed | Get Job, Get Salaries, Search Companies, Search Jobs |
| Instagram | Get Post, Get Post Comments, Get Profile, Get User Posts, Get User Reels, Search Posts, Search Users |
| LinkedIn | Get Company, Get Company Employees, Get Company Posts, Get Job, Get Post, Get Profile, Search Ads, Search Jobs, Search People, Search Posts |
| Pinterest | Get Board Pins, Get Pin, Get User Boards, Search Pins |
| Shopify | Get Product, Get Store Products, Search Store Products |
| Spotify | Get Artist, Get Playlist Tracks, Get Track, Search Catalog |
| Threads | Get Post, Get Post Replies, Get Profile, Get User Posts, Search Posts |
| TikTok | Get Hashtag Videos, Get Profile, Get Profile Videos, Get Trending Videos, Get User Followers, Get Video, Get Video Comments, Get Video Transcript, Search Users |
| X (Twitter) | Get Community Tweets, Get Profile, Get Trending Tweets, Get Tweet, Get User Tweets |
| YouTube | Get Channel, Get Channel Videos, Get Playlist Videos, Get Video, Get Video Comments, Get Video Transcript, Search Videos |
| Zillow | Get Comparable Homes, Get Property, Get Property by Address, Get Property by URL, Get Zestimate History, Search Agents, Search Homes |

**Any Endpoint** calls any other route of the Tapline API. The [API reference](https://tapline.sh/docs) lists all routes.

## Usage

- **Return All and Limit:** list operations read more pages until they have the number of items you ask for. Each page is a separate request and can use credits. Start with a small limit.
- **Simplify:** this is on by default and returns the most used fields. Turn it off to get the full response.
- **Credits:** requests for data use Tapline credits. See the [prices](https://tapline.sh/pricing). **Account > Get Credit Balance** shows what is left.
- **Errors:** the node shows the message from the API and the next step. To continue after an error, set **On Error** in the node settings.
- **AI Agent:** you can connect this node to an AI Agent as a tool. Choose the resource and operation, then let the model fill in the fields.

## Example workflows

Download a file, then choose **Import from File** in n8n.

- [Find Google Maps leads with emails and save them to Google Sheets](https://github.com/TaplineData/n8n-nodes-tapline/blob/main/examples/google-maps-leads-to-google-sheets.json)
- [Summarize a YouTube video from its transcript with AI](https://github.com/TaplineData/n8n-nodes-tapline/blob/main/examples/youtube-transcript-to-ai-summary.json)
- [Save the latest Instagram posts of a profile to Google Sheets](https://github.com/TaplineData/n8n-nodes-tapline/blob/main/examples/instagram-posts-to-google-sheets.json)

## Compatibility

Tested with n8n 2.50.20.

## Resources

- [Tapline API reference](https://tapline.sh/docs)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- Support: [open an issue](https://github.com/TaplineData/n8n-nodes-tapline/issues) or write to hello@tapline.sh

Tapline is not affiliated with the sites in the list above. Their names belong to their owners.

## Development

`npm run generate` rebuilds the operations from the Tapline OpenAPI spec. `scripts/operations.json` holds the list of operations. `npm test` builds the node and runs the tests.

## License

[MIT](LICENSE)
