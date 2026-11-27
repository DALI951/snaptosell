# SnapToSell

**Turn a single product photo into a complete, ready-to-publish e-commerce launch kit in seconds.**

SnapToSell is an AI-powered e-commerce marketing workbench built with Next.js App Router, Tailwind CSS, and Google Gemini 2.5 Flash (`@google/genai`). Upload any product photo, enter your price, choose your language and brand tone, and SnapToSell analyzes the actual product image to generate conversion-focused copy tailored for Instagram, TikTok, and Facebook sellers.

---

## Key Features

- **Photo-to-Launch-Kit Vision Analysis**: Accepts JPG, PNG, and WebP photos (up to 15 MB, automatically optimized in the browser) and inspects visual details, materials, colors, and use cases directly with Gemini 2.5 Flash.
- **3 High-Converting Ad Captions**: Generates three distinct direct-response angles — **Pain-Point**, **Urgency/Offer**, and **Short & Punchy** — naturally integrating your product price.
- **15–30s Short-Form Video / UGC Script**: Produces a complete TikTok / Reels / Shorts creator script split into **Hook (0–3s)**, **Problem & Product Demo Body**, **Call to Action**, and **Visual & Filming Directions**.
- **Product Listing Copy & 8 Hashtags**: Creates a polished **Product Title**, **5 scannable benefit-driven bullet points**, and **8 targeted hashtags**.
- **4 Native Languages with Automatic RTL Support**:
  - `English`
  - `French`
  - `Arabic (Modern Standard)` *(automatic `dir="rtl"` layout)*
  - `Arabic (Tunisian/Darija)` *(authentic everyday Tunisian Arabic script + automatic `dir="rtl"` layout)*
- **3 Brand Tones**: `Direct & Salesy`, `Luxury & Minimal`, and `Fun & Casual`.
- **One-Click Copy & `.txt` Export**: Copy any individual caption, script block, listing section, or hashtag set in one click, or export the complete launch kit as a clean `.txt` file.

---

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Turbopack, `output: "standalone"`) & React 19
- **Language**: TypeScript 5
- **Styling & Icons**: Tailwind CSS v4 (`@tailwindcss/turbopack`) & [Lucide React](https://lucide.dev/)
- **AI Model & SDK**: `gemini-2.5-flash` via [`@google/genai`](https://www.npmjs.com/package/@google/genai) with strict structured JSON schema output
- **CI/CD & Packaging**: GitHub Actions automated build, validation, and standalone GitHub Releases pipeline

---

## Local Development Setup

### Prerequisites

- **Node.js 22+** (or Node.js 20+) and **npm**
- A free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/DALI951/snaptosell.git
cd snaptosell

# 2. Install dependencies
npm install

# 3. Create your local environment file
cp .env.example .env.local
```

Open `.env.local` and replace the placeholder with your real key:

```dotenv
GEMINI_API_KEY=your_actual_gemini_api_key
```

Start the development server:

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production standalone Next.js bundle |
| `npm run start` | Start the Next.js production server |
| `npm run lint` | Run ESLint across the project |
| `npx tsc --noEmit` | Run strict TypeScript type-checking |

---

## GitHub Releases (Automated Standalone Builds)

SnapToSell includes a complete CI/CD pipeline in [`.github/workflows/build-release.yml`](.github/workflows/build-release.yml).

### How Automated Releases Work

Every push to `main`, every version tag matching `v*` (e.g., `v1.0.0`), or manual **Actions → Build & Release SnapToSell → Run workflow** trigger automatically:

1. Installs dependencies cleanly via `npm ci` on Node.js 22.
2. Runs full quality gates: `npx tsc --noEmit`, `npm run lint`, and `npm run build` (using Next.js `output: "standalone"`).
3. Packages a self-contained production server bundle containing `.next/standalone`, `.next/static`, `public/`, `.env.example`, `README.md`, `start.sh`, and `start.bat`.
4. Generates compressed release archives and checksums:
   - `SnapToSell-<version>-standalone.tar.gz`
   - `SnapToSell-<version>-standalone.zip`
   - `SHA256SUMS.txt`
5. Uploads workflow build artifacts (14-day retention) and publishes/updates the corresponding **GitHub Release**.

### Running a Downloaded Standalone Release

No source checkout, `npm install`, or build step is required — only **Node.js 22+** and your Gemini API key.

**Verify integrity (optional):**

```bash
sha256sum -c SHA256SUMS.txt
```

**macOS / Linux:**

```bash
tar -xzf SnapToSell-v1.0.0-standalone.tar.gz
cd snaptosell
cp .env.example .env.local
# Add your GEMINI_API_KEY to .env.local
./start.sh
```

**Windows (PowerShell):**

```powershell
Expand-Archive SnapToSell-v1.0.0-standalone.zip -DestinationPath .
cd snaptosell
Copy-Item .env.example .env.local
# Add your GEMINI_API_KEY to .env.local
.\start.bat
```

Open **[http://localhost:3000](http://localhost:3000)**. You can customize `PORT` or `HOSTNAME` via `.env.local` or shell environment variables before running the start script.

---

## Deploy to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in the [Vercel Dashboard](https://vercel.com/new).
3. Under **Environment Variables**, add:
   - **Name**: `GEMINI_API_KEY`
   - **Value**: your Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
4. Click **Deploy**. Vercel automatically detects Next.js and serves both the frontend UI and the `/api/generate` Route Handler.

---

## API Reference

### `POST /api/generate`

Analyzes a base64-encoded product photo with Gemini 2.5 Flash and returns a structured e-commerce launch kit.

#### Request Headers

```http
Content-Type: application/json
```

#### Request Body (`GenerateRequestPayload`)

```json
{
  "imageBase64": "<base64-encoded image string, with or without data:image/...;base64, prefix>",
  "mimeType": "image/jpeg",
  "price": "89 TND",
  "productName": "Minimalist Leather Crossbody Bag",
  "language": "Arabic (Tunisian/Darija)",
  "tone": "Direct & Salesy"
}
```

| Field | Type | Required | Constraints / Allowed Values |
| --- | --- | --- | --- |
| `imageBase64` | `string` | Yes | Non-empty base64 string (max 15 MB encoded length; optional `data:image/...;base64,` prefix is stripped automatically) |
| `mimeType` | `string` | Yes | `"image/jpeg"` \| `"image/png"` \| `"image/webp"` |
| `price` | `string` | Yes | Non-empty trimmed string (max 60 characters) |
| `productName` | `string` | No | Optional seller note / product hint (max 160 characters) |
| `language` | `string` | Yes | `"English"` \| `"French"` \| `"Arabic (Modern Standard)"` \| `"Arabic (Tunisian/Darija)"` |
| `tone` | `string` | Yes | `"Direct & Salesy"` \| `"Luxury & Minimal"` \| `"Fun & Casual"` |

#### Success Response (`200 OK` — `GenerateSuccessResponse`)

```json
{
  "kit": {
    "product_title": "string",
    "bullet_points": [
      "Benefit 1",
      "Benefit 2",
      "Benefit 3",
      "Benefit 4",
      "Benefit 5"
    ],
    "ad_captions": [
      {
        "angle": "Pain-Point",
        "copy": "string"
      },
      {
        "angle": "Urgency/Offer",
        "copy": "string"
      },
      {
        "angle": "Short & Punchy",
        "copy": "string"
      }
    ],
    "ugc_script": {
      "hook": "0-3s scroll-stopping opening line",
      "body": "Problem + product demonstration beats",
      "cta": "Direct call to action with price",
      "visual_directions": "Concise shot-by-shot framing and visual cues"
    },
    "hashtags": [
      "#tag1",
      "#tag2",
      "#tag3",
      "#tag4",
      "#tag5",
      "#tag6",
      "#tag7",
      "#tag8"
    ]
  },
  "meta": {
    "language": "Arabic (Tunisian/Darija)",
    "tone": "Direct & Salesy",
    "price": "89 TND",
    "productName": "Minimalist Leather Crossbody Bag",
    "generatedAt": "2026-11-27T21:55:00.000Z"
  }
}
```

#### Error Response (`400` / `429` / `500` — `GenerateErrorResponse`)

```json
{
  "error": "Human-readable error message",
  "details": "Optional diagnostic details"
}
```
