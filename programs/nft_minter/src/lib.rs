use anchor_lang::prelude::*;
use mpl_core::{
    instructions::{CreateV1CpiBuilder, TransferV1CpiBuilder},
    types::{Asset, Creator, Royalties, Transferable},
    ID as MPL_CORE_ID,
};

declare_id!("9L4vJHkReqyWj9FvgB7wWkRjf8BYeJ9pCEjZVhjEAQi2");

#[program]
pub mod nft_minter {
    use super::*;

    /// Mints a soulbound NFT to a specified wallet address
    ///
    /// This instruction creates a non-transferable (soulbound) NFT using Metaplex Core.
    /// The NFT cannot be transferred once minted and is permanently bound to the specified address.
    ///
    /// # Arguments
    /// * `ctx` - The instruction context containing all required accounts
    /// * `name` - The name of the NFT
    /// * `uri` - The metadata URI pointing to off-chain JSON metadata
    /// * `symbol` - The symbol/ticker for the NFT collection
    pub fn mint_soulbound_nft(
        ctx: Context<MintSoulboundNft>,
        name: String,
        uri: String,
        symbol: String,
    ) -> Result<()> {
        // Validate input strings
        require!(!name.is_empty(), MintError::InvalidName);
        require!(!uri.is_empty(), MintError::InvalidUri);
        require!(name.len() <= 200, MintError::NameTooLong);
        require!(uri.len() <= 200, MintError::UriTooLong);

        // Build the CreateV1 instruction for Metaplex Core
        CreateV1CpiBuilder::new(&ctx.accounts.mpl_core_program)
            .asset(&ctx.accounts.asset)
            .collection(None)
            .authority(&ctx.accounts.payer)
            .payer(&ctx.accounts.payer)
            .owner(&ctx.accounts.recipient)
            .system_program(&ctx.accounts.system_program)
            // Create a non-transferable asset by not allowing transfers
            .transferable(Some(Transferable::No))
            .name(name)
            .uri(uri)
            .symbol(symbol)
            .creators(vec![Creator {
                address: ctx.accounts.payer.key(),
                share: 100,
                verified: true,
            }])
            .royalties(Some(Royalties {
                basis_points: 0,
                creators: vec![],
            }))
            .invoke()?;

        msg!("Successfully minted soulbound NFT to {}", ctx.accounts.recipient.key());

        Ok(())
    }
}

/// Accounts required for minting a soulbound NFT
#[derive(Accounts)]
pub struct MintSoulboundNft<'info> {
    /// The newly created asset/NFT that will be minted
    #[account(mut)]
    pub asset: Signer<'info>,

    /// The payer account that will cover transaction fees and funding
    #[account(mut)]
    pub payer: Signer<'info>,

    /// The recipient wallet address that will own the soulbound NFT
    /// This account does not need to be a signer
    pub recipient: AccountInfo<'info>,

    /// The Metaplex Core program account
    /// Required to create the NFT according to Metaplex Core standards
    #[account(address = MPL_CORE_ID)]
    pub mpl_core_program: Program<'info, mpl_core::Program>,

    /// The System Program for account creation
    pub system_program: Program<'info, System>,
}

/// Custom error types for the minting process
#[error_code]
pub enum MintError {
    #[msg("NFT name cannot be empty")]
    InvalidName,

    #[msg("Metadata URI cannot be empty")]
    InvalidUri,

    #[msg("NFT name is too long (max 200 characters)")]
    NameTooLong,

    #[msg("Metadata URI is too long (max 200 characters)")]
    UriTooLong,
}
