"use client";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Table, useMediaQuery, useTheme } from "@mui/material";
import Moment from "react-moment";

import { type SslCertificate } from "@/api/gen/portal/v1/ssl_pb";
import { toDate } from "@/components/api";

interface CertificateDetailsProps {
    cert: SslCertificate;
    onClose: () => void;
    open: boolean;
}

const CertificateDetails = ({ cert, onClose, open }: CertificateDetailsProps) => {

    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down("lg"));
    return <Dialog maxWidth="lg" sx={{ px: 1, py: 1 }} open={open} onClose={onClose}
        fullScreen={fullScreen}>
        <DialogTitle sx={{ borderBottom: "1px solid lightgray" }} >Zertifikatdetails</DialogTitle>
        <DialogContent>
            <Table sx={{ my: 2 }}>
                <tbody>
                    <tr>
                        <td><b>Common Name</b></td>
                        <td>{cert.commonName}</td>
                    </tr>
                    <tr style={{ verticalAlign: "baseline" }}>
                        <td><b>Subject Alternative Names</b></td>
                        <td>{cert.subjectAlternativeNames.join(", ")}</td>
                    </tr>
                    <tr>
                        <td><b>Serial</b></td>
                        <td>{cert.serial}</td>
                    </tr>
                    <tr>
                        <td><b>Gültig ab</b></td>
                        <td>{cert.notBefore && <Moment format="DD.MM.YYYY" date={toDate(cert.notBefore)}></Moment>}</td>
                    </tr>
                    <tr>
                        <td><b>Gültig bis</b></td>
                        <td>{cert.expires && <Moment format="DD.MM.YYYY" date={toDate(cert.expires)}></Moment>}</td>
                    </tr>
                    <tr>
                        <td><b>Erstellt</b></td>
                        <td>{cert.created && <Moment format="DD.MM.YYYY HH:mm" date={toDate(cert.created)}></Moment>}</td>
                    </tr>
                    <tr>
                        <td><b>Nutzer</b></td>
                        <td>{cert.issuedBy}</td>
                    </tr>
                    <tr>
                        <td><b>Verfahren</b></td>
                        <td>{cert.source}</td>
                    </tr>
                    <tr>
                        <td><b>CA</b></td>
                        <td>{cert.ca}</td>
                    </tr>
                </tbody>
            </Table>
        </DialogContent>
        <DialogActions>
            <Button variant="outlined" color="inherit" onClick={onClose}>Schließen</Button>
        </DialogActions>
    </Dialog>;
};

export default CertificateDetails;
