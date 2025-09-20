import { createNft, fetchDigitalAsset, mplTokenMetadata } from "@metaplex-foundation/mpl-token-metadata";
import { airdropIfRequired, getExplorerLink, getKeypairFromFile } from "@solana-developers/helpers";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { generateSigner, keypairIdentity, percentAmount, publicKey } from "@metaplex-foundation/umi";
import { clusterApiUrl, Connection, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";

const connection = new Connection(clusterApiUrl("devnet"));

const user = await getKeypairFromFile();

await airdropIfRequired(
    connection, 
    user.publicKey, 
    1 * LAMPORTS_PER_SOL, 
    0.5 * LAMPORTS_PER_SOL
);

console.log("Loaded User: ", user.publicKey.toBase58());

const umi = createUmi(connection.rpcEndpoint);
umi.use(mplTokenMetadata());

const umiUser = umi.eddsa.createKeypairFromSecretKey(user.secretKey);
umi.use(keypairIdentity(umiUser));

console.log("set up Umi instance for user");

const collectionMint = generateSigner(umi);

const transaction = createNft(umi, {
    mint: collectionMint,
    name: "Shiver's collection",
    symbol: "SC",  
    uri: "https://raw.githubusercontent.com/codejutsu1/new_collection/refs/heads/main/sample-colllection",
    sellerFeeBasisPoints: percentAmount(0),
    isCollection: true,
}
);

console.log(collectionMint.publicKey);

await transaction.sendAndConfirm(umi);


let createdCollectionNft;
const maxRetries = 5;
let attempt = 0;
while (attempt < maxRetries) {
    try {
        createdCollectionNft = await fetchDigitalAsset(
            umi,
            collectionMint.publicKey,
        );
        console.log("Successfully fetched collection NFT.");
        break; // Exit the loop if successful
    } catch (e) {
        if (e.name === 'AccountNotFoundError' && attempt < maxRetries - 1) {
            console.log(`Attempt ${attempt + 1} failed. Retrying in 2 seconds...`);
            await new Promise(resolve => setTimeout(resolve, 2000));
            attempt++;
        } else {
            console.error("Failed to fetch collection NFT after multiple attempts:", e);
            throw e; // Rethrow the error if it's not a temporary issue or retries are exhausted
        }
    }
}

// const createdCollectionNft = await fetchDigitalAsset(
//     umi,
//     collectionMint.publicKey,
// )

if(createdCollectionNft) {
    console.log(
        `Created Collection Address is ${getExplorerLink(
            "address",
            createdCollectionNft.mint.publicKey,
            "devnet"
        )}`
    )
}