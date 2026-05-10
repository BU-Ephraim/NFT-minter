import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import * as web3 from "@solana/web3.js";
import { NftMinter } from "../target/types/nft_minter";
import * as assert from "assert";

describe("NFT Minter - Soulbound NFT", () => {
  // Configure the client to use the local cluster
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.NftMinter as Program<NftMinter>;

  it("Successfully mints a soulbound NFT", async () => {
    // Generate a new keypair for the NFT asset
    const assetKeypair = web3.Keypair.generate();
    
    // Use the provider's wallet as the payer
    const payer = provider.wallet as anchor.Wallet;

    // Generate a random recipient address
    const recipient = web3.Keypair.generate();

    // NFT metadata
    const nftName = "Soulbound Certificate";
    const nftUri = "https://arweave.net/sample-metadata";
    const nftSymbol = "SBC";

    console.log("Minting NFT with the following details:");
    console.log(`- Name: ${nftName}`);
    console.log(`- URI: ${nftUri}`);
    console.log(`- Symbol: ${nftSymbol}`);
    console.log(`- Asset: ${assetKeypair.publicKey.toBase58()}`);
    console.log(`- Recipient: ${recipient.publicKey.toBase58()}`);
    console.log(`- Payer: ${payer.publicKey.toBase58()}`);

    // Execute the mint instruction
    const txSignature = await program.methods
      .mintSoulboundNft(nftName, nftUri, nftSymbol)
      .accounts({
        asset: assetKeypair.publicKey,
        payer: payer.publicKey,
        recipient: recipient.publicKey,
      })
      .signers([assetKeypair])
      .rpc();

    console.log(`\nTransaction signature: ${txSignature}`);

    // Verify the transaction was successful by fetching it
    const txDetails = await provider.connection.getTransaction(txSignature, {
      commitment: "confirmed",
    });

    assert.ok(txDetails, "Transaction should exist on the blockchain");
    assert.strictEqual(
      txDetails.meta.err,
      null,
      "Transaction should execute without errors"
    );

    console.log("✓ Soulbound NFT minted successfully!");
  });

  it("Rejects NFT with empty name", async () => {
    const assetKeypair = web3.Keypair.generate();
    const payer = provider.wallet as anchor.Wallet;
    const recipient = web3.Keypair.generate();

    try {
      await program.methods
        .mintSoulboundNft("", "https://arweave.net/sample-metadata", "SBC")
        .accounts({
          asset: assetKeypair.publicKey,
          payer: payer.publicKey,
          recipient: recipient.publicKey,
        })
        .signers([assetKeypair])
        .rpc();

      assert.fail("Should have thrown an error for empty name");
    } catch (error) {
      assert.ok(
        error.message.includes("InvalidName"),
        "Should reject with InvalidName error"
      );
      console.log("✓ Correctly rejected NFT with empty name");
    }
  });

  it("Rejects NFT with empty URI", async () => {
    const assetKeypair = web3.Keypair.generate();
    const payer = provider.wallet as anchor.Wallet;
    const recipient = web3.Keypair.generate();

    try {
      await program.methods
        .mintSoulboundNft("Test NFT", "", "SBC")
        .accounts({
          asset: assetKeypair.publicKey,
          payer: payer.publicKey,
          recipient: recipient.publicKey,
        })
        .signers([assetKeypair])
        .rpc();

      assert.fail("Should have thrown an error for empty URI");
    } catch (error) {
      assert.ok(
        error.message.includes("InvalidUri"),
        "Should reject with InvalidUri error"
      );
      console.log("✓ Correctly rejected NFT with empty URI");
    }
  });

  it("Rejects NFT with name exceeding max length", async () => {
    const assetKeypair = web3.Keypair.generate();
    const payer = provider.wallet as anchor.Wallet;
    const recipient = web3.Keypair.generate();
    const longName = "A".repeat(201); // Exceeds 200 char limit

    try {
      await program.methods
        .mintSoulboundNft(longName, "https://arweave.net/sample-metadata", "SBC")
        .accounts({
          asset: assetKeypair.publicKey,
          payer: payer.publicKey,
          recipient: recipient.publicKey,
        })
        .signers([assetKeypair])
        .rpc();

      assert.fail("Should have thrown an error for name too long");
    } catch (error) {
      assert.ok(
        error.message.includes("NameTooLong"),
        "Should reject with NameTooLong error"
      );
      console.log("✓ Correctly rejected NFT with name exceeding max length");
    }
  });

  it("Rejects NFT with URI exceeding max length", async () => {
    const assetKeypair = web3.Keypair.generate();
    const payer = provider.wallet as anchor.Wallet;
    const recipient = web3.Keypair.generate();
    const longUri = "https://arweave.net/" + "A".repeat(201); // Exceeds 200 char limit

    try {
      await program.methods
        .mintSoulboundNft("Test NFT", longUri, "SBC")
        .accounts({
          asset: assetKeypair.publicKey,
          payer: payer.publicKey,
          recipient: recipient.publicKey,
        })
        .signers([assetKeypair])
        .rpc();

      assert.fail("Should have thrown an error for URI too long");
    } catch (error) {
      assert.ok(
        error.message.includes("UriTooLong"),
        "Should reject with UriTooLong error"
      );
      console.log("✓ Correctly rejected NFT with URI exceeding max length");
    }
  });

  it("Mints multiple NFTs to different recipients", async () => {
    const payer = provider.wallet as anchor.Wallet;

    // Mint 3 NFTs to different recipients
    for (let i = 0; i < 3; i++) {
      const assetKeypair = web3.Keypair.generate();
      const recipient = web3.Keypair.generate();

      const txSignature = await program.methods
        .mintSoulboundNft(
          `Soulbound NFT #${i + 1}`,
          `https://arweave.net/metadata-${i}`,
          "SBC"
        )
        .accounts({
          asset: assetKeypair.publicKey,
          payer: payer.publicKey,
          recipient: recipient.publicKey,
        })
        .signers([assetKeypair])
        .rpc();

      const txDetails = await provider.connection.getTransaction(txSignature, {
        commitment: "confirmed",
      });

      assert.ok(txDetails, `Transaction ${i + 1} should exist on the blockchain`);
      assert.strictEqual(txDetails.meta.err, null, `Transaction ${i + 1} should succeed`);
    }

    console.log("✓ Successfully minted 3 soulbound NFTs to different recipients");
  });
});
