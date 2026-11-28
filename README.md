# FreelanceHub

Escrow-based micro-task marketplace (MERN + Socket.io). Clients lock the budget in escrow, freelancers deliver in a live workspace, and payment releases on approval (10% platform fee). Admins resolve disputes.

## Folder structure

```
freelancehub/
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── uploads/                  # local deliverables when Cloudinary is not configured
│   └── src/
│       ├── server.js             # HTTP + Socket.io (cookie-authenticated rooms per task)
│       ├── app.js                # Express app, security middleware, route mounting
│       ├── config/db.js
│       ├── models/               # User, Task, Proposal, Submission, EscrowTransaction, Message, Dispute
│       ├── middleware/           # auth (protect/optionalAuth/restrictTo), error, upload (multer + Cloudinary)
│       ├── controllers/          # auth, task, proposal, submission, message, dispute, wallet
│       ├── routes/               # auth, task, proposal, dispute, wallet
│       └── utils/                # escrow service, tx helper, chat, access, seed
└── client/
    ├── .env.example
    ├── index.html, vite.config.js, tailwind.config.js, postcss.config.js
    └── src/
        ├── main.jsx, App.jsx, index.css
        ├── api/                  # axios instance (interceptors), socket factory
        ├── context/AuthContext.jsx
        ├── components/           # Navbar (mode toggle), TaskCard, ProtectedRoute, Toast, ui
        ├── utils/format.js
        └── pages/                # Landing, Auth, Marketplace, PostTask, TaskDetail,
                                  # ClientDashboard, FreelancerDashboard, Workspace,
                                  # WalletPage, AdminDisputes
```

## Local setup

Prerequisites: Node 18+, MongoDB (local or Atlas).

### 1. Server
```bash
cd server
cp .env.example .env        # then edit JWT_SECRET and MONGO_URI
npm install
npm run seed                # optional demo data + accounts
npm run dev                 # http://localhost:5000
```

### 2. Client
```bash
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

### Demo accounts (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@freelancehub.com | Admin@123 |
| Client (wallet pre-funded) | client@demo.com | Demo@123 |
| Freelancer | freelancer@demo.com | Demo@123 |

### Server `.env`
| Variable | Purpose |
|---|---|
| `MONGO_URI` | Mongo connection string |
| `USE_TRANSACTIONS` | `true` only on a replica set (Atlas, or `mongod --replSet`). Makes every escrow move atomic |
| `JWT_SECRET` | Long random string (required) |
| `CLIENT_URL` | Allowed CORS origin and cookie origin |
| `COOKIE_SAMESITE` | `lax` locally; `none` (+HTTPS) if client and API are on different domains |
| `PLATFORM_FEE_PERCENT` | Default 10 |
| `ALLOW_SIMULATED_TOPUP` | `true` for local testing; **`false` in production** |
| `CLOUDINARY_*` | Optional. Blank = files stored in `server/uploads` |

### Client `.env`
`VITE_API_URL` (with `/api`) and `VITE_SOCKET_URL` (without).

## End-to-end test script
1. Log in as **client@demo.com**, go to Post a task, fill the form -> draft is created.
2. On the task page, click **Pay into escrow** (wallet is pre-funded; otherwise Wallet -> Add funds). Status becomes `OPEN_FUNDED`.
3. In another browser/incognito, log in as **freelancer@demo.com**, open the task from the Marketplace, send a proposal.
4. Client accepts the proposal -> `IN_PROGRESS`. Both open the workspace and chat live.
5. Freelancer submits a link/file -> `UNDER_REVIEW`.
6. Client clicks **Request revision** (back to `IN_PROGRESS`) or **Approve and release payment** (-> `COMPLETED`, freelancer wallet +90%).
7. Dispute path: raise a dispute during `IN_PROGRESS`/`UNDER_REVIEW`, log in as admin, open Disputes, rule for client (refund) or freelancer (payout).

## Escrow design
- Money is stored as integer cents. `EscrowTransaction` is an append-only ledger (`TOPUP`, `ESCROW_FUND`, `ESCROW_RELEASE`, `ESCROW_REFUND`, `PLATFORM_FEE`, `WITHDRAWAL`).
- Funding debits the wallet with a guarded `findOneAndUpdate` (`walletBalance >= amount`), so a balance can never go negative.
- Accepting a bid below the budget refunds the difference to the client automatically.
- A dispute sets `escrowStatus=FROZEN`; only an admin ruling can release or refund it.
- Authorization is ownership-based (client of the task / assigned freelancer / admin). The Client/Freelancer toggle only changes the UI.

## Swapping the simulated wallet for Stripe
`wallet.controller.js#topUp` is the only place money enters the system. For production:
1. Create a Stripe `PaymentIntent` for the top-up amount and confirm it in the client with Stripe.js.
2. Credit the wallet **only** in a signature-verified `payment_intent.succeeded` webhook (use `express.raw` on that route).
3. For payouts, replace `withdraw` with a Stripe Connect transfer to the freelancer's connected account.
4. Set `ALLOW_SIMULATED_TOPUP=false`.
Everything downstream (escrow, release, refund, fees) is unchanged.

## API summary
| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/logout` | JWT in httpOnly cookie (Bearer also accepted) |
| GET/PATCH | `/api/auth/me`, `/api/auth/mode`, `/api/auth/profile` | |
| GET | `/api/tasks` | Public: funded tasks; `q, category, minBudget, maxBudget, sort, page` |
| POST | `/api/tasks` | Create `DRAFT` |
| GET | `/api/tasks/:id` | Public if `OPEN_FUNDED`, else participants/admin |
| POST | `/api/tasks/:id/fund` | Wallet -> escrow, `OPEN_FUNDED` |
| POST | `/api/tasks/:id/cancel` | Refund while unassigned |
| GET/POST | `/api/tasks/:id/proposals` | Client lists / freelancer bids |
| PATCH | `/api/proposals/:id/accept` | `IN_PROGRESS` |
| POST | `/api/tasks/:id/submissions` | multipart `files[]`, `links`, `note` -> `UNDER_REVIEW` |
| POST | `/api/tasks/:id/revision` / `approve` | Client review |
| POST | `/api/tasks/:id/disputes` | -> `DISPUTED`, escrow frozen |
| GET/PATCH | `/api/disputes`, `/:id`, `/:id/resolve` | Admin only |
| GET/POST | `/api/wallet`, `/topup`, `/withdraw` | |

Socket events: `workspace:join`, `message:send`, `message:new`, `typing`.

## Before going live
Set `USE_TRANSACTIONS=true` on a replica set, `NODE_ENV=production`, HTTPS, disable simulated top-ups, integrate Stripe webhooks, and add automated tests around `utils/escrow.js`.
