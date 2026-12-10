# Dream2Makers corporate website

Open **index.html** in the project folder to view the built website on your computer. The production export is in **dist**. All site assets are included.

## Open the admin panel

Double-click **Open-Admin.cmd** in this folder. It opens the owner editor in your browser using a local session. Keep the launcher window open while you edit. If the browser does not open automatically, use the address printed in that window.

| To change | Open in the editor |
| --- | --- |
| Page text, buttons, links, search titles and descriptions | **Pages & blocks**, then choose a page or section |
| Page layout | **Pages & blocks** to add text, image, video, gallery or call-to-action blocks, move them, or hide them |
| A new standalone page | **Pages & blocks → Add page**, then add its path to **Navigation & footer** if visitors should see it in the menu |
| A new business area such as Dream2Makers Education | **Divisions → Add division**. Choose its URL slug, name and artwork. The site includes it on the homepage, divisions page and footer |
| A portfolio entry | **Projects → Add project**. Choose its division and catalogue filter. Use **Publish on website** to show it and **Feature on homepage** to feature it |
| Project filters or research articles | **Project categories** or **Research articles** |
| Pictures and video | **Media library**. After uploading, choose the asset in a page, project, division or brand field |
| The opening video, logo, homepage artwork, colours or typeface | **Brand & intro**. Choose an MP4 or WebM under **Intro video** and enable **Play the intro** |
| Shared text, menus, footer links or enquiries | **Website copy**, **Navigation & footer** or **Contact channels** |

Use **Preview** to inspect a draft. **Apply changes** saves all pending edits and rebuilds the local website. Open **View website** to check the result. The intro plays once per browser session. To see a changed intro, open the website in a fresh private window with regular motion enabled. Each upload supports up to 32 MiB.

Local edits are saved in **content/website.json**, and uploaded media is kept in **public/uploads/**. Keep both when backing up or moving the site. Before the first save, the editor reads its starting content from **src/data/**. After that save, use the editor for content updates.

## Local development

Use Node.js 22.18 or newer. No additional dependency installation is required.

```powershell
cd D:\Dream2Makers_website\official-site
node scripts/serve.mjs
```

Open the local address printed in the terminal (normally http://127.0.0.1:4173/). Source or asset changes trigger a rebuild. Refresh the browser to see them. The PORT environment variable can override the default.

## Project structure

| Path | Contents |
| --- | --- |
| src/data/company.ts | Brand, homepage, About, SEO origin |
| src/data/navigation.ts | Main navigation |
| src/data/divisions.ts | Division descriptions, focus areas, artwork and links |
| src/data/projects.ts | Portfolio entries, publication flags, gallery assets, statuses and categories |
| src/data/research.ts | Research domains and editorial entries |
| src/data/careers.ts | Opportunity areas and careers copy |
| src/data/contact.ts | Contact categories, confirmed emails, application URL, social links, location and optional form endpoint |
| src/components/ui.mjs | Shared layouts, navigation, cards, galleries and intro |
| src/pages.mjs | Page composition and route generation |
| public/images/ | Optimized WebP imagery |
| public/assets/ | Stylesheet, browser JavaScript and favicon |
| scripts/ | Build, verification and local development server |
| dist/ | Generated files ready to deploy |

HTML is generated at build time using Node.js, typed content files and reusable JavaScript templates. Each page is a standalone document with its own metadata. The browser script handles the intro, mobile navigation and enquiry controls. The site includes Home, About, Divisions, Projects, Research, Careers, Contact, division and project pages, category views, a research article, privacy and terms pages and a 404 page.

## Enquiries and launch settings

Empty contact channels remain hidden. In draft mode the form creates a local text file. Set a confirmed email to activate the email action or set applicationUrl to link to a careers service. A configured formEndpoint must accept cross-origin multipart POST requests, returning an HTTP success status after delivery is accepted. The fields are name, email, organisation, type and message. Test with the real provider before enabling submissions.

The intro plays once per browsing session. Visitors can skip it. Reduced-motion and storage-restricted visits see the static homepage. Replace the text brand treatment and system typeface when approved corporate logo or licensed web-font files are available. Set publicOrigin in company.ts to the confirmed HTTPS origin with no trailing slash to enable indexing and canonical links. Confirm final project visibility, contact details, social links and legal copy before public launch.

## Production build and deployment

```powershell
node scripts/build.mjs
node scripts/check.mjs
node scripts/serve.mjs --production
```

For static hosting, generate a fresh visitor export with **npm run build** and deploy **dist/**. Replace the full export on each release so removed pages disappear. Configure missing routes to serve 404.html with a 404 status. A static deployment needs another upload after local edits.

The hosted editor uses a separate build, **npm run build:hosted**, for the Sites Worker. Deploy its server bundle through the Worker hosting workflow. It requires the **BUCKET** R2 binding and the **D2M_ADMIN_EMAIL** runtime setting for the signed-in owner's email. The hosted **/admin/** editor saves to that site's storage. Local and hosted edits have separate histories.
