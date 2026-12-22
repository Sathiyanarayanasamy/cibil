# Deploy to Netlify
Drag-and-drop upload publishes the website but not the API. Use GitHub or the CLI.

## GitHub
1. Upload the unzipped contents to the root of a repo (keep the folders).
2. Netlify: Add new project > Import an existing project > pick the repo > Deploy.

## Or CLI (from this folder; needs Node.js)
    npx netlify-cli login
    npx netlify-cli deploy --prod

## API key
Until API_KEYS is set, the API accepts the public placeholder key `demo-key`.
It is not private: anyone can use it. Set your own key before adding real data;
`demo-key` then stops working.

Netlify > your project > Project configuration > Environment variables:
add API_KEYS = your key (comma-separate several). Then redeploy.

## Test
    curl https://YOUR-SITE.netlify.app/health
    curl -H "x-api-key: YOUR_KEY" https://YOUR-SITE.netlify.app/credit-score/ABCDE1234F

## Agent code
    import os, requests
    BASE = "https://YOUR-SITE.netlify.app"
    HEADERS = {"x-api-key": os.environ["CIBIL_API_KEY"]}
    r = requests.get(f"{BASE}/credit-report/ABCDE1234F", headers=HEADERS, timeout=30)
    r.raise_for_status()
    print(r.json())
