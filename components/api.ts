import { type Timestamp, timestampDate } from "@bufbuild/protobuf/wkt";
import { type Client, Code, ConnectError, createClient, type Interceptor } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { getSession } from "next-auth/react";

import { DomainsService } from "@/api/gen/portal/v1/domains_pb";
import { EabService } from "@/api/gen/portal/v1/eab_pb";
import { SmimeService } from "@/api/gen/portal/v1/smime_pb";
import { SslService } from "@/api/gen/portal/v1/ssl_pb";

import { Config } from "./config";

/**
 * Creates the transport for one of the public portal APIs. The APIs are spoken
 * using the Connect protocol with JSON payloads, so every call is a plain
 * `POST <host>/portal.v1.<Service>/<Method>` with `Content-Type: application/json`.
 */
function transport(baseUrl: string, accessToken?: string) {
    const auth: Interceptor = (next) => async (req) => {
        if (accessToken) {
            req.header.set("Authorization", `Bearer ${accessToken}`);
        }
        return await next(req);
    };
    return createConnectTransport({ baseUrl, useBinaryFormat: false, interceptors: [auth] });
}

export function domainsClient(accessToken?: string): Client<typeof DomainsService> {
    return createClient(DomainsService, transport(Config.DomainHost, accessToken));
}

export function eabClient(accessToken?: string): Client<typeof EabService> {
    return createClient(EabService, transport(Config.EabHost, accessToken));
}

export function sslClient(accessToken?: string): Client<typeof SslService> {
    return createClient(SslService, transport(Config.PkiHost, accessToken));
}

export function smimeClient(accessToken?: string): Client<typeof SmimeService> {
    return createClient(SmimeService, transport(Config.PkiHost, accessToken));
}

/** The time between two attempts to collect a requested certificate. */
const collectIntervalMs = 5 * 1000;

/** The time after which waiting for a requested certificate is given up. */
const collectTimeoutMs = 15 * 60 * 1000;

/**
 * Issues a server certificate for the given CSR and returns the PEM encoded
 * certificate chain.
 *
 * The CA may need several minutes. Instead of keeping a single request open
 * all the time, the certificate is requested and then collected by polling
 * with short requests. So connections terminated by a proxy or a restarted
 * backend only delay the collection instead of failing the issuance.
 */
export async function issueSslCertificate(accessToken: string, csr: string, signal?: AbortSignal): Promise<string> {
    let client = sslClient(accessToken);
    // Not repeated on errors: every successful request issues a certificate.
    const request = await client.requestCertificate({ csr }, { timeoutMs: collectTimeoutMs, signal });
    if (request.certificate) {
        return request.certificate;
    }
    const deadline = Date.now() + collectTimeoutMs;
    for (;;) {
        try {
            const { certificate } = await client.collectCertificate({ transactionId: request.transactionId }, { timeoutMs: 60 * 1000, signal });
            if (certificate) {
                return certificate;
            }
        } catch (error) {
            // The access token may expire while waiting, so continue with the
            // token of the refreshed session.
            if (hasCode(error, Code.Unauthenticated)) {
                const refreshed = (await getSession())?.accessToken;
                if (refreshed && refreshed !== accessToken) {
                    accessToken = refreshed;
                    client = sslClient(accessToken);
                    continue;
                }
            }
            // Single attempts may fail (e.g. network hiccups, busy backend).
            const retry = !signal?.aborted && (hasCode(error, Code.Unavailable) || hasCode(error, Code.DeadlineExceeded) || hasCode(error, Code.Unknown));
            if (!retry) {
                throw error;
            }
        }
        if (Date.now() > deadline) {
            throw new ConnectError("certificate was not issued in time", Code.DeadlineExceeded);
        }
        await new Promise((resolve) => setTimeout(resolve, collectIntervalMs));
        signal?.throwIfAborted();
    }
}

/** Returns the message the server sent along with a failed call, if there is any. */
export function errorMessage(error: unknown): string | undefined {
    return error instanceof ConnectError ? error.rawMessage : undefined;
}

/** Reports whether a call failed with the given Connect error code. */
export function hasCode(error: unknown, code: Code): boolean {
    return error instanceof ConnectError && error.code === code;
}

/** Converts an optional protobuf timestamp to a date. */
export function toDate(timestamp?: Timestamp): Date | undefined {
    return timestamp ? timestampDate(timestamp) : undefined;
}

export { Code };
