# `daemon-payment-router`

A Ubiquibot plugin that enables on-demand cross-chain token bridging via Bungee Exchange. Contributors can bridge their rewards to any supported destination chain using a simple GitHub comment command.

## Features

- **Cross-Chain Bridging**: Bridge tokens to 20+ supported chains via Bungee Exchange
- **Permit2 Integration**: Uses Permit2 for secure, gasless token transfers
- **Automatic Route Optimization**: Bungee automatically finds the best bridge route
- **Real-Time Status Updates**: Monitors bridge transactions and updates GitHub comments with progress
- **Token Swapping**: Automatically swaps tokens on destination chain if needed

## Prerequisites

- A good understanding of how the [kernel](https://github.com/ubiquity/ubiquibot-kernel) works
- Basic understanding of Ubiquibot configuration
- Access to Bungee Exchange API (optional, public endpoint available)
- Treasury wallet with encrypted private key

## Getting Started

1. Clone the repository
2. Install dependencies using `bun` (recommended) or `npm`:
   ```bash
   bun install
   ```

## Configuration

### Plugin Settings

Add the plugin to your `.ubiquibot-config.yml`:

```yaml
plugins:
  - name: daemon-payment-router
    id: daemon-payment-router
    uses:
      - plugin: http://localhost:4000 # or your deployed URL
        with:
          # Required: Encrypted treasury private key
          # Format: PRIVATE_KEY:ORG_ID or PRIVATE_KEY:ORG_ID:REPO_ID
          evmPrivateEncrypted: "encrypted_private_key_here"

          # Optional: Bungee API key (for higher rate limits)
          bungeeApiKey: "your_bungee_api_key"

          # Optional: Maximum slippage tolerance (default: 1, which represents 1%)
          maxSlippage: 1
```

### Environment Variables

Required environment variables (set in `.dev.vars` for local development or GitHub Secrets for production):

```bash
# Required
X25519_PRIVATE_KEY=your_x25519_private_key  # For decrypting treasury key
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key

# Optional
LOG_LEVEL=info
KERNEL_PUBLIC_KEY=your_kernel_public_key
NODE_ENV=development
```

## Usage

### Bridge Command

Bridge the entire permit reward amount to a destination chain:

```
/bridge <chain> <tokenToReceive> [optionalAddress]
```

**Examples:**

```
/bridge base USDC
/bridge arbitrum USDT
/bridge ethereum DAI 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
```

**Parameters:**

- `chain`: Destination chain name (e.g., `base`, `arbitrum`, `ethereum`, `polygon`)
- `tokenToReceive`: Token symbol to receive on destination chain (e.g., `USDC`, `USDT`, `DAI`)
- `optionalAddress`: (Optional, currently not used) Custom recipient address - tokens are sent to the beneficiary address from the permit reward

**How it works:**

1. Retrieves the sender's wallet address from Supabase
2. Finds the most recent permit reward comment in the issue
3. Extracts and decodes permits from the comment
4. Matches the permit to the sender's wallet address
5. Validates the permit hasn't been claimed (nonce check)
6. Verifies treasury private key matches permit owner
7. Gets optimal bridge route from Bungee Exchange (bridges the entire permit amount)
8. Handles token approvals if needed
9. Signs typed data and submits the bridge transaction
10. Monitors bridge status (polls every 30 seconds for up to 10 minutes)
11. Updates GitHub comments with transaction status and explorer links

**Note:** The entire permit reward amount is bridged - you don't need to specify an amount. The permit's amount is automatically used.

## Architecture

The plugin is organized into focused modules:

```
src/
├── handlers/                    # Command handlers
│   └── bridge-command.ts        # Bridge command handler
├── services/                    # Business logic services
│   ├── bridge-service.ts        # Bridge execution flow
│   ├── chain-service.ts         # Chain/token resolution
│   ├── permit-extraction-service.ts # Extract permits from comments
│   ├── treasury-service.ts      # Treasury key management
│   ├── approval-service.ts      # Token approvals
│   ├── signature-service.ts     # Typed data signing
│   └── comment-service.ts       # GitHub comment management
├── parsers/                     # Parsing utilities
│   ├── command-parser.ts        # Bridge command parsing
│   └── permit-comment-parser.ts # Permit comment parsing
├── routing/                     # External API clients
│   └── bungee-client.ts         # Bungee Exchange API client
├── adapters/                    # Data adapters
│   └── supabase/                # Supabase database adapters
├── types/                       # TypeScript type definitions
├── helpers/                     # Utility functions
│   ├── web3.ts                  # Web3 utilities
│   ├── permit2.ts               # Permit2 utilities
│   └── github.ts                # GitHub utilities
├── action.ts                    # GitHub Actions entry point
├── index.ts                     # Plugin entry point
└── worker.ts                    # Cloudflare Worker entry point
```

## Supported Chains

The plugin supports all chains available through Bungee Exchange, including:

- Ethereum
- Base
- Arbitrum
- Optimism
- Polygon
- Avalanche
- BSC
- Gnosis Chain (source chain)
- And 20+ more...

## Supported Tokens

Common tokens supported on most chains:

- USDC
- USDT
- DAI
- WETH
- ETH (native)
- And many more...

## Development

### Running Locally

**Cloudflare Worker Mode (using Wrangler):**

```bash
bun run worker
```

The worker will be available at `http://localhost:4000`

**Development Mode (using Bun directly):**

```bash
bun run dev:bun
```

The development server will be available at `http://localhost:4000`

**Testing:**
Send a POST request to test the plugin:

```bash
curl -X POST http://localhost:4000/ \
  -H "Content-Type: application/json" \
  -d '{
    "stateId": "",
    "eventName": "issue_comment.created",
    "eventPayload": { /* GitHub webhook payload */ },
    "settings": { /* plugin settings */ },
    "ref": "",
    "authToken": ""
  }'
```

### Deployment

**Cloudflare Workers:**
The plugin can be deployed as a Cloudflare Worker using the Worker Deploy workflow. Requires:

- Cloudflare Account
- `CLOUDFLARE_ACCOUNT_ID` in GitHub Secrets
- `CLOUDFLARE_API_TOKEN` in GitHub Secrets

**GitHub Actions:**
The plugin runs as a GitHub Action via the `.github/workflows/compute.yml` workflow when triggered by the kernel. The workflow executes the built plugin from `dist/index.js`.

**Note:** The plugin can be deployed in two ways:

- As a Cloudflare Worker (for serverless execution)
- As a GitHub Action (for compute workflow execution)

Both deployment methods use the same codebase but different entry points (`worker.ts` for Workers, `action.ts` for GitHub Actions).

## How It Works

1. **Event Trigger**: Plugin listens for `issue_comment.created` events
2. **Command Parsing**: Parses `/bridge` command from comment body
3. **Wallet Lookup**: Retrieves the sender's wallet address from Supabase
4. **Permit Extraction**: Extracts permit rewards from bot comments in the issue
5. **Permit Matching**: Finds the permit reward matching the sender's wallet address
6. **Validation**:
   - Validates permit hasn't been claimed (checks nonce)
   - Verifies treasury private key matches permit owner
7. **Route Finding**: Queries Bungee Exchange for optimal bridge route
8. **Transaction Execution**:
   - Handles token approvals if needed (via ApprovalService)
   - Signs typed data for Permit2 (via SignatureService)
   - Submits bridge transaction to Bungee
9. **Status Monitoring**: Polls Bungee API for bridge completion (up to 10 minutes)
10. **Comment Updates**: Updates GitHub comments with transaction status and explorer links

## Security

- Treasury private keys are encrypted using X25519 encryption
- Private keys are scoped to specific organizations/repositories
- Permits are validated before use to prevent double-spending
- All transactions are signed server-side with treasury keys

## Error Handling

The plugin handles various error scenarios:

- Invalid commands are ignored
- Missing permits result in clear error messages
- Bridge failures are reported with transaction hashes
- Timeouts are handled gracefully with status updates

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

[Add your license here]

## Related Projects

- [Ubiquibot Kernel](https://github.com/ubiquity/ubiquibot-kernel) - Core bot infrastructure
- [Bungee Exchange](https://www.bungee.exchange/) - Cross-chain bridge aggregator
- [Permit2](https://github.com/Uniswap/permit2) - Token approval standard
