# CrossSignal AI · Private investigator frontend

## Start here

**Preview the design.** Double-click CrossSignal-Noir.html. The standalone preview contains synthetic data, with no install, account or server required. It cannot sign in or download real case PDFs.

**Connect to FastAPI.** Extract the whole SignalDesk folder to D:\cross signal, alongside Cross_signal_ai. Keep it outside the repository. With Node.js installed, double-click Start-CrossSignal.cmd, or open PowerShell in SignalDesk and run `node launch.mjs`. Open the address printed in the terminal, usually http://127.0.0.1:5174. If 5174 is busy the launcher chooses an available port. Keep the window open. Ctrl+C stops it.

The dist production build is included. The launcher serves it without npm installation. The existing frontend can stay on port 5173.

## Explore the workspace

The wave is an animated background, not a time series. Its clickable labels show actual counts from the current workspace. Use the pause control or your operating system's reduced-motion setting to stop the animation.

Use Evidence focus to page through indicators and open a nearby report. Up to nine report nodes are displayed per indicator. Select Full graph for the larger network. Drag to pan and use + and − to zoom. Open a report, review a relationship, and start an investigation with both reports. Ctrl+K opens search.

The sample has 48 synthetic reports. Sample edits stay in memory until reload or login. For text classification, upload, correlation, campaign analysis and case PDFs, connect with an authorized account.

## Connect to the existing FastAPI demo

In a separate PowerShell terminal run these commands, or leave your existing demo running on port 8000.

~~~powershell
Set-Location "D:\cross signal\Cross_signal_ai"
.\backend\.venv\Scripts\python.exe -m backend.demo serve
~~~

Click the account control at the top right, labeled **Connect backend** on desktop. Use the generated email and password from the demo terminal. The UI switches fully to backend data. The API is proxied only to http://127.0.0.1:8000/api. Changes made when connected affect that running backend. Use the isolated demo for testing. Uploaded files and text are sent only when you submit them. Use only synthetic or appropriate public data.

1. Submit an SMS, email or call transcript with New report. TXT or CSV works for each, EML for email. CSV requires a content column.
2. Run correlation from Correlations. Review the score and evidence before saving an analyst decision. A link score is a heuristic, separate from the classifier's suspicious probability.
3. In Campaigns, run the analysis to regroup the current results. Graphs include up to 200 reports. A shared indicator does not by itself confirm a campaign.
4. Start a case from a campaign, a relationship, a single report, or Cases. Open a saved case to download its PDF.
5. Click Connected and sign out before closing the tab so the backend can revoke your session. Reloading forgets the in-memory token and returns to sample mode without revoking the server session.

If sign-in fails, check http://127.0.0.1:8000/api/health and use the current credentials. Restarting the isolated demo starts a fresh workspace. For validation errors check the message below the form. The backend operator controls permissions, storage and model selection.

## Edit locally

React, TypeScript, Vite, D3 Force and Lucide. Open only My_Frontend in your editor. Close the compiled launcher before starting the development server on the same port.

~~~powershell
npm ci
npm run dev
~~~

After edits run `npm run build` to update dist. Run `node offline.mjs` after rebuilding to regenerate the single-file preview. Run `npm test` for local static serving and API client contract checks. Tests use simulated responses. The API definitions correspond to the backend-dev API handoff and schema version 2.1.0. This is a local frontend, without deployment configuration. No changes to the shared repository are necessary.
