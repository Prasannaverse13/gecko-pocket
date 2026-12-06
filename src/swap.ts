import { transact } from "@solana-mobile/mobile-wallet-adapter-protocol-web3js";
import { VersionedTransaction } from "@solana/web3.js";
import { Buffer } from "buffer";
import { APP_IDENTITY } from "./config";

/** Sign and send a server built swap with the user's MWA wallet. Returns the base58 signature. */
export async function signAndSend(base64Tx: string, mwaAuthToken: string | null): Promise<string> {
  const tx = VersionedTransaction.deserialize(Uint8Array.from(Buffer.from(base64Tx, "base64")));
  return transact(async (wallet) => {
    await wallet.authorize({ chain: "solana:mainnet", identity: APP_IDENTITY, auth_token: mwaAuthToken || undefined });
    const sigs = await wallet.signAndSendTransactions({ transactions: [tx] });
    return sigs[0];
  });
}
