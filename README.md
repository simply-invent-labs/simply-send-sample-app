# SimplySend - Node.js SDK Sample Web Application

<p align="center">
  <img src="public/logo.png" alt="SimplySend Logo" width="120" />
</p>

A clean, premium, glassmorphic Node.js web application designed to test both the Transactional and Marketing APIs from the `simplysend` SDK.

---

## Features
- **Transactional Sends (`tapi`)**: Interactive form to send OTPs, alerts, and system triggers.
- **Marketing Sends (`mapi`)**: Form to send newsletter campaigns to subscriber list audiences (`subscriptionGroupId`).
- **Secure Credentials**: Credentials (`SIMPLYSEND_ACCOUNT_ID`, `SIMPLYSEND_TAPI_KEY`, `SIMPLYSEND_MAPI_KEY`) are kept safe on the server side in a `.env` file and never exposed to the frontend.

---

## Project Structure
- `server.js` - Secure Express API routing and SDK client integration.
- `public/` - Static frontend content containing:
  - `index.html` - Transactional email sending interface.
  - `marketing.html` - Marketing campaign email sending interface.
  - `style.css` - Sleek dark glassmorphic stylesheet.

---

## Setup & Execution

### 1. Clone the Repository
Clone the repository to your local development machine:
```bash
git clone https://github.com/simply-invent-labs/simply-send-sample-app.git
cd simply-send-sample-app
```

### 2. Configure Settings
Create a `.env` file in the root of the project folder:
```bash
cp .env.example .env
```

Open the `.env` file and populate it with your SimplySend dashboard credentials:
```env
SIMPLYSEND_ACCOUNT_ID=your_account_id_here
SIMPLYSEND_TAPI_KEY=your_transactional_api_key_here
SIMPLYSEND_MAPI_KEY=your_marketing_api_key_here
PORT=3005
```

### 3. Install Dependencies
Install Express and link the local Node.js SDK:
```bash
npm install
```

### 4. Start the Server
Start the development server:
```bash
npm start
```

Open your browser and navigate to:
- **Transactional Tester**: [http://localhost:3000](http://localhost:3000)
- **Marketing Tester**: [http://localhost:3000/marketing.html](http://localhost:3000/marketing.html)

---

## Security & Dependency Maintenance

To ensure the application remains secure and free from dependency vulnerabilities, follow these steps:

### 1. Update Express (or other dependencies)
To upgrade Express to the latest version:
```bash
npm install express@latest
```

### 2. Audit Dependencies
Check the dependency tree for known security issues:
```bash
npm audit
```

### 3. Fix Vulnerabilities Automatically
Apply safe security patches automatically:
```bash
npm audit fix
```
Review major dependency upgrades separately and test them before updating; avoid forcing incompatible upgrades into a release.

---

## License
MIT

### Regional domain use cases

Set `SIMPLYSEND_REGION` to `us`, `au`, `ca`, or `eu` and use credentials belonging to that region. An explicit `SIMPLYSEND_WAPI_URL` overrides the region's default API URL.

`GET /api/domain-use-cases` demonstrates `client.domains.getUseCases()` with the Node SDK. Its response contains `data.useCases`; select an available entry by `useCase` (`tx` or `mk`) and pass its `id` unchanged to `client.domains.create()` as `useCaseId`.

Public IDs are `TX-US-EST-1` / `MK-US-EST-1`, `TX-AU-SYD-1` / `MK-AU-SYD-1`, `TX-CA-CNT-1` / `MK-CA-CNT-1`, and `TX-EU-FRK-1` / `MK-EU-FRK-1`. Use discovery rather than hardcoding an ID when switching regions. The response does not expose internal provider-region metadata.

```javascript
const { data: { useCases } } = await client.domains.getUseCases();
const transactional = useCases.find(item => item.useCase === 'tx' && item.canSendEmail);
if (!transactional) throw new Error('Transactional domain setup is unavailable in this region');
const domain = await client.domains.create({
  domain: 'example.com',
  useCaseId: transactional.id,
});
console.log(domain.dnsRecords);
```

Regional sending applies to all three clients: Web Setup, transactional and marketing. `SIMPLYSEND_REGION` accepts `us`, `au`, `ca`, or `eu`; an explicit API URL overrides it for that client. Use SDK 6.1.0 or later, or configure each API URL explicitly using the selected region in the [API reference](https://simplysend.dev/docs/api). Never reuse credentials from another region. This example app should not be exposed publicly with live credentials without adding authentication and access controls suitable for your deployment.

After SDK 6.1.0 has been published, run `npm install simplysend@^6.1.0` in this app to refresh its dependency and lockfile before testing or deploying it. Do not rely on an existing installed 6.0.0 package to apply the `region` option.
