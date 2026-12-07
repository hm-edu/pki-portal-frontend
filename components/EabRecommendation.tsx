"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Modal from "@mui/material/Modal";
import Typography from "@mui/material/Typography";

import { type ExternalAccountKey } from "@/api/gen/portal/v1/eab_pb";
import { Config } from "@/components/config";
import { modalTheme } from "@/components/theme";

interface EabRecommendationProps {
    token?: ExternalAccountKey;
    onClose: () => void;
}

const EabRecommendation = ({ token, onClose }: EabRecommendationProps) => {

    const id = token?.id ?? "";
    const key_bytes = token?.keyBytes ?? "";

    const register_acme_sh = `acme.sh --register-account \\
    --server ${Config.AcmeHost}/acme/acme/directory \\
    --email noreply@notused.local \\
    --eab-kid "${id}" \\
    --eab-hmac-key "${key_bytes}"`;

    const issue_acme_sh = `acme.sh --issue \\
    --standalone \\
    --keylength ec-384 \\
    --server ${Config.AcmeHost}/acme/acme/directory \\
    -d dummy.your.domain`;

    const certbot = `certbot certonly \\
    --standalone --non-interactive --agree-tos --email noreply@notused.local \\
    --server ${Config.AcmeHost}/acme/acme/directory  \\
    --key-type ecdsa \\
    --elliptic-curve secp384r1 \\
    --eab-kid ${id} \\
    --eab-hmac-key ${key_bytes} \\
    --issuance-timeout 300 \\
    --domains dummy.your.domain `;

    return <Modal open={token != undefined} onClose={() => { onClose(); }} aria-labelledby="modal-modal-title" aria-describedby="modal-modal-description" >
        <Box sx={{ ...modalTheme, width: 1000 }}>
            <Typography id="modal-modal-title" variant="h6" component="h2">
                    Vorgeschlagene Konfigurationen
            </Typography>
            <Box sx={{ height: 680 }}>
                {(token?.keyBytes == undefined || token.keyBytes == "" || token.boundAt) && <Alert severity="warning">Account bereits registriert!</Alert>}
                    Registrierung acme.sh
                <pre>
                    <code style={{ width: "100%", display: "inline-block" }}> {register_acme_sh} </code>
                </pre>
                    Zertifikatsbezug acme.sh
                <pre>
                    <code style={{ width: "100%", display: "inline-block" }}> {issue_acme_sh} </code>
                </pre>
                    Zertifikatsbezug certbot (ab Version 2.0)
                <pre>
                    <code style={{ width: "100%", display: "inline-block" }}> {certbot} </code>
                </pre>
            </Box>
        </Box>
    </Modal >;
};

export default EabRecommendation;
