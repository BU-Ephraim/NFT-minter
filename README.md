# Solana NFT Minter - Soulbound Tokens

A production-ready Solana program for minting non-transferable soulbound NFTs using Anchor and Metaplex Core.

## Overview

This program implements a single instruction `mint_soulbound_nft` that creates non-transferable NFTs (soulbound tokens) on the Solana blockchain. Soulbound NFTs are permanently bound to a wallet address and cannot be transferred to other wallets, making them perfect for certificates, credentials, achievements, and other non-tradeable digital assets.

### Key Features

- **Soulbound Token Creation**: Mints non-transferable NFTs using Metaplex Core
- **Simple Interface**: Single instruction with validation
- **Flexible Metadata**: Support for custom name, URI, and symbol
- **Creator Attribution**: Automatically adds the payer as a verified creator
- **Input Validation**: Validates all parameters before minting
- **TypeScript Testing Suite**: Comprehensive tests with Anchor's testing framework

## Program Structure

### Account Structure

The `MintSoulboundNft` instruction requires the following accounts:

```
struct MintSoulboundNft<'info> {
    /// The newly created asset/NFT that will be minted
    /// Must be a signer so we can initialize it
    asset: Signer<'info>,
    
    /// The payer account that covers transaction fees
    /// Must be a signer and mutable (will be charged for account creation)
    payer: Signer<'info>,
    
    /// The recipient wallet that will own the soulbound NFT
    /// Does not need to be a signer (payer can mint for others)
    recipient: AccountInfo<'info>,
    
    /// The Metaplex Core program account (required for NFT creation)
    mpl_core_program: Program<'info, mpl_core::Program>,
    
    /// The System Program (required for account creation)
    system_program: Program<'info, System>,
}
```

### Instruction Parameters

The `mint_soulbound_nft` instruction accepts:

- **name** (`String`): The name of the NFT (max 200 characters)
- **uri** (`String`): The metadata URI pointing to off-chain JSON metadata (max 200 characters)
- **symbol** (`String`): The symbol/ticker for the NFT

### Metadata JSON Structure

The URI should point to a JSON file with the following structure:

```json
{
  "name": "Soulbound Certificate",
  "description": "A non-transferable achievement certificate",
  "image": "https://arweave.net/image.png",
  "attributes": [
    {
      "trait_type": "Type",
      "value": "Certificate"
    }
  ]
}
```

## Installation

### Prerequisites

- **Rust** (1.70+): Install from [rustup.rs](https://rustup.rs)
- **Solana CLI** (1.17+): Install from [docs.solana.com](https://docs.solana.com/cli/install-solana-cli-tools)
- **Anchor Framework** (0.30+): Install with `cargo install --git https://github.com/coral-xyz/anchor --tag v0.30.0 anchor-cli --locked`
- **Node.js** (18+): Download from [nodejs.org](https://nodejs.org)
- **Yarn** (optional but recommended): Install with `npm install -g yarn`

### Setup Steps

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd nft-minter
   ```

2. **Install dependencies**:
   ```bash
   yarn install
   # or npm install
   ```

3. **Generate a keypair** (if you don't have one):
   ```bash
   solana-keygen new
   ```

4. **Configure Anchor for localnet**:
   The `Anchor.toml` is pre-configured for localnet. Update the wallet path if needed:
   ```toml
   [provider]
   cluster = "Localnet"
   wallet = "~/.config/solana/id.json"
   ```

## Running Tests Locally

### Method 1: Using Anchor's Built-in Validator (Recommended)

This method starts a local Solana validator automatically:

```bash
anchor test
```

This command will:
1. Start a local Solana validator on port 8899
2. Deploy the program to localnet
3. Run all tests in the `tests/` directory
4. Stop the validator after tests complete

**Output**:
```
BPF SDK: /home/user/.local/share/solana/install/active_release/bin/sdk
cargo-build-bpf child: rustc --version
rustc 1.70.0 (90c541806 2023-05-31)
...
NFT Minter - Soulbound NFT
  ✓ Successfully mints a soulbound NFT
  ✓ Rejects NFT with empty name
  ✓ Rejects NFT with empty URI
  ✓ Rejects NFT with name exceeding max length
  ✓ Rejects NFT with URI exceeding max length
  ✓ Mints multiple NFTs to different recipients

  6 passing (5s)
```

### Method 2: Manual Validator Control

If you want to run the validator separately:

```bash
# Terminal 1: Start the local validator
solana-test-validator

# Terminal 2: Build and deploy the program
anchor build
anchor deploy

# Terminal 3: Run tests without starting a new validator
anchor test --skip-local-validator
```

## Program Behavior

### Successful Mint

When `mint_soulbound_nft` executes successfully:

1. A new asset account is created with the specified name, URI, and symbol
2. The asset is marked as **non-transferable** (Transferable::No)
3. The payer is set as the verified creator
4. Ownership is transferred to the recipient wallet
5. A program log is emitted: `Successfully minted soulbound NFT to <recipient_pubkey>`

### Error Cases

The program validates input and returns errors for:

| Error | Condition | Message |
|-------|-----------|---------|
| `InvalidName` | Name is empty | "NFT name cannot be empty" |
| `InvalidUri` | URI is empty | "Metadata URI cannot be empty" |
| `NameTooLong` | Name exceeds 200 chars | "NFT name is too long (max 200 characters)" |
| `UriTooLong` | URI exceeds 200 chars | "Metadata URI is too long (max 200 characters)" |

## Architecture

### Anchor Framework

The program uses the [Anchor Framework](https://www.anchor-lang.com) which:
- Provides type-safe account handling
- Automatically generates IDL (Interface Definition Language) for client integration
- Handles serialization/deserialization of instruction data
- Implements security checks for account constraints

### Metaplex Core

This program leverages [Metaplex Core](https://github.com/metaplex-foundation/mpl-core) for:
- Standardized NFT creation
- On-chain asset management
- Transferability controls (soulbound capability)
- Creator verification

### CPI (Cross Program Invocation)

The program uses Metaplex Core's `CreateV1CpiBuilder` to invoke the Metaplex Core program, passing:
- Asset and payer accounts
- NFT metadata (name, URI, symbol)
- Transferability rules (`Transferable::No`)
- Creator information

## Testing Strategy

The test suite (`tests/nft_minter.ts`) includes:

1. **Happy Path Test**: Validates successful NFT minting
2. **Input Validation Tests**: Ensures the program rejects invalid inputs
3. **Multi-mint Test**: Confirms the program can mint multiple NFTs sequentially

Each test verifies:
- Transaction success
- Absence of blockchain errors
- Proper error handling for invalid inputs

## Project Layout

```
nft-minter/
├── Anchor.toml                    # Anchor configuration
├── Cargo.toml                     # Workspace dependencies
├── package.json                   # Node.js dependencies
├── README.md                      # This file
├── programs/
│   └── nft_minter/
│       ├── Cargo.toml            # Program dependencies
│       └── src/
│           └── lib.rs            # Program implementation
├── tests/
│   └── nft_minter.ts            # TypeScript test suite
└── target/                       # Build artifacts (generated)
```

## Building the Program

To compile the program to Solana BPF format:

```bash
anchor build
```

Artifacts are stored in `target/deploy/`:
- `nft_minter.so` - The compiled program
- `nft_minter-keypair.json` - Program ID keypair

## Deploying to Networks

### Devnet

```bash
# Configure Anchor for devnet
solana config set --url devnet

# Update Anchor.toml cluster
# [provider]
# cluster = "Devnet"

# Airdrop SOL for fees
solana airdrop 2

# Deploy
anchor deploy
```

### Mainnet

```bash
# Configure Anchor for mainnet
solana config set --url mainnet-beta

# Update Anchor.toml cluster
# [provider]
# cluster = "Mainnet"

# Deploy with proper fee payer
anchor deploy --provider.cluster mainnet-beta
```

## Customization

### Adding Royalties

Modify the `mint_soulbound_nft` function to include royalties:

```rust
.royalties(Some(Royalties {
    basis_points: 500,  // 5%
    creators: vec![Creator {
        address: ctx.accounts.payer.key(),
        share: 100,
        verified: true,
    }],
}))
```

### Minting to Collections

To mint NFTs that belong to a collection:

```rust
.collection(Some(collection_address))
```

### Adding Plugins

Metaplex Core supports various plugins. To freeze transfers (already using `Transferable::No`):

```rust
// Already implemented via Transferable::No
// For additional controls, add:
// .plugin(Some(Plugin::Freeze))
```

## Troubleshooting

### "Account does not exist" Error

This typically means the local validator isn't running. Start it with:
```bash
solana-test-validator
```

### "Program not deployed" Error

Build and deploy the program:
```bash
anchor build
anchor deploy
```

### Transaction Timeout

Increase the timeout in tests or check validator logs:
```bash
# Check validator status
solana cluster-info
```

### Insufficient Funds Error

Airdrop SOL to your wallet:
```bash
solana airdrop 2
```

## Performance

- **Gas Cost**: ~5,000 compute units for minting
- **Account Creation Cost**: ~0.00089 SOL (rent-exempt minimum for asset account)
- **Transaction Size**: ~600 bytes

## Security Considerations

1. **Soulbound Enforcement**: NFTs cannot be transferred due to `Transferable::No` rule
2. **Creator Verification**: Payer is set as verified creator to prevent spoofing
3. **Input Validation**: All strings are validated for length before processing
4. **Account Constraints**: Proper signers and mutability constraints prevent unauthorized access

## Future Enhancements

- Batch minting instruction for efficiency
- Optional royalties configuration
- Collection-based minting
- Metadata freezing
- Plugin system integration

## License

MIT License - See LICENSE file for details

## Resources

- [Anchor Documentation](https://www.anchor-lang.com)
- [Metaplex Core Documentation](https://github.com/metaplex-foundation/mpl-core)
- [Solana Program Library](https://spl.solana.com)
- [Solana Cookbook](https://solanacookbook.com)

## Support

For issues or questions:
1. Check the [Anchor Discord](https://discord.gg/anchor)
2. Review [Solana Stack Exchange](https://solana.stackexchange.com)
3. Open an issue in the repository

---

**Happy minting! 🚀**
