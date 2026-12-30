# Alevado Consulting | Loop preview

Open **Alevado.html** in Chrome or Edge with **loops/** in the same directory. This offline copy embeds the nine 1080p posters and loads each video from disk. Extract the complete preview zip before opening it.

## Playback

The hero and eight modules loop at their original speed. Scrolling changes only the active section, progress and captions. Select any of the four steps with a pointer, touch or the arrow keys. A module's play button controls the film independently. The floating navigation collapses to a single menu button. The footer controls motion for the page. Reduced motion starts with posters.

The intro checks the layout fonts, the first rendered frame and whether the browser has a playable buffer. The progress line reflects these checks. Skip it at any time by scrolling or choosing Skip intro. After five seconds, the page opens with a full-resolution poster even if the connection is too slow. On suitable connections, the player can preload the adjacent film after the current one is fully buffered.

The web preview shows a local line illustration while its poster loads. The poster remains behind the video until a decoded frame arrives. Only the current chapter plays. Leaving the page or opening a dialog pauses playback. Skipping several sections stops their pending media requests. A slow connection can still delay or interrupt playback. There is no lower-resolution stream.

The original clips in ../vids are unchanged. The nine workplace films have individual colour corrections and use silent 1920 × 1080 AVC at 24 fps. The intro keeps its original video stream. The page fades the lower edge of each film into its background. The video files retain their embedded corner marks. The first poster selection and framing coordinates come from cues.json.

## Editor and web build

Run `node editor/server.cjs` in the project root and visit http://127.0.0.1:48761/admin. The first run displays a private setup code. Sign in with your password and authenticator. Preview drafts before publishing locally. Publishing updates site.js and Alevado.html, plus the site.js and appearance.json files inside the current web-loop build.

In **Appearance**, choose the website colour palette and light or dark mode, then select **Publish**. Only published settings reach visitors. On the local editor server, open pages check for palette changes every three seconds. A hosted copy checks appearance.json every 15 seconds while visible. Publish the updated files to the host for remote visitors to receive changes. Offline file copies use their embedded appearance and must be reopened after a local publish. The history panel can restore previous content. The forms only validate entries on the device. They do not send or store enquiries.

Run `npm install` inside motion to install build dependencies. Run `node grade.cjs` with FFmpeg available only when you need to recreate the media. Run `npm run build` after editing or publishing to rebuild both previews. The build uses the wordmark in looks/assets and fonts in looks/fonts.

Serve only the contents of **motion/web-loop** for the HTTP preview. The web package includes local fonts, stills, videos and marks. It excludes the editor and credentials. Enable MP4 byte ranges and gzip or Brotli for text resources. The build checks the compressed JavaScript size. The preview retains noindex while forms are in demonstration mode.

Both previews include the [SAP logo](https://commons.wikimedia.org/wiki/File:SAP_2011_logo.svg). Confirm permissions ahead of publication and review the [SAP trademark guidance](https://www.sap.com/about/legal/trademark.html). Alevado is an independent consultancy.

## Placement marks

Names and placement counts were supplied by Alevado. These marks identify employers only. They are not client, partnership or endorsement claims. Confirm employer identity and branding permissions before public release.

- [Renault Nissan Technology & Business Centre India](https://rntbci.in/images/rntbci-logo-2025.svg) is the assumed organisation for Renault Nissan.
- [HTC Global Services](https://www.htcinc.com/wp-content/uploads/2025/09/htcglobalhtcnxtlogo-websiteversion-v02@3x.png) is the left-hand mark in the original dual lockup.
- [Tata Consultancy Services](https://en.wikipedia.org/wiki/File:Tata_Consultancy_Services.svg)
- [Bosch](https://assets.bosch.com/media/global/bosch_logo_res_260x85.webp)
- [HP](https://commons.wikimedia.org/wiki/File:HP_logo_2025.svg)
- [Accenture](https://commons.wikimedia.org/wiki/File:Accenture.svg)
- [Infosys](https://commons.wikimedia.org/wiki/File:Infosys_logo.svg)
- [Deloitte](https://commons.wikimedia.org/wiki/File:Logo_of_Deloitte.svg)
- i-NOVATE Group appears as text pending confirmation of its logo.
