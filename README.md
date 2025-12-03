# QR Item Tracker (Client-Side Prototype)

Single-page HTML/CSS/JavaScript experience that lets users tag possessions with QR codes, track status changes, and coordinate secure recovery messages — all in-browser with in-memory data.

## Features

- User profile capture to attach owner contact to every item.
- Item tagging form that stores metadata, optional photo, category, and generates QR codes via the public `api.qrserver.com` endpoint.
- Inventory table with CRUD actions (edit, delete) plus workflow controls to mark items as lost or recovered.
- Cart selection + `Clear Cart` control for batching items slated for recovery.
- Lost items board, secure finder messaging inbox, and dashboard KPIs.
- Monthly lost items report table derived from in-memory history.

## Running the Prototype

1. Open `index.html` in any modern browser (double-click from the file explorer or via a simple static web server).
2. Fill the **User** tab and save the profile.
3. Navigate to **Items** to tag belongings and preview generated QR codes.
4. Use **Lost Items**, **Messages**, **Dashboard**, and **Monthly Report** tabs to exercise recovery flows.

> Data lives only for the current browser session; refresh clears everything. Use a lightweight static server such as `npx serve .` if you need CORS-friendly file loading for larger images.


