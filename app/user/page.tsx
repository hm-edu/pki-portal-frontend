"use client";

import AddCircleOutlinedIcon from "@mui/icons-material/AddCircleOutlined";
import DeleteIcon from "@mui/icons-material/Delete";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import { green } from "@mui/material/colors";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import LinearProgress from "@mui/material/LinearProgress";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { DataGrid, type GridColDef, type GridPaginationModel, type GridSlots } from "@mui/x-data-grid";
import { deDE } from "@mui/x-data-grid/locales";
import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";

import { type SmimeCertificate } from "@/api/gen/portal/v1/smime_pb";
import { smimeClient, toDate } from "@/components/api";
import { Config } from "@/components/config";
import { dataGridStyle } from "@/components/theme";

const SmimeCertificates = () => {
    const [open, setOpen] = useState(false);
    const [noReason, setNoReason] = useState(true);
    const reason = useRef<TextFieldProps>(null);
    const [pageModel, setPageModel] = useState<GridPaginationModel>({ page: 0, pageSize: 50 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<undefined | boolean | string>(undefined);
    const [selection, setSelection] = useState<SmimeCertificate | undefined>(undefined);
    const [certificates, setCertificates] = useState<Array<SmimeCertificate>>([]);
    const { data: session, status } = useSession();
    const [revoking, setRevoking] = useState(false);

    async function revoke() {
        const item = selection;
        if (session) {
            if (item?.serial) {
                setRevoking(true);
                try {
                    await smimeClient(session.accessToken).revokeCertificate({ serial: item.serial, reason: (reason.current?.value as string) });
                    await load();
                    setSelection(undefined);
                    setRevoking(false);
                    setOpen(false);
                } catch (error) {
                    Sentry.captureException(error);
                    setRevoking(false);
                    return;
                }
            }
        }
    }
    async function load() {
        if (status == "authenticated") {
            Sentry.setUser({ email: session?.user?.email?? "" });
            try {
                const response = await smimeClient(session.accessToken).listCertificates({ email: session.user.email ?? "" }, { timeoutMs: 60 * 1000 });
                setCertificates(response.certificates.filter((cert) => cert.serial));
                setLoading(false);
            } catch (error) {
                Sentry.captureException(error);
                setLoading(false);
                setError(true);
            };
        } else if (status == "unauthenticated") {
            setLoading(false);
            setCertificates([]);
            setError("Bitte melden Sie sich an!");
        }
    }

    if (Config.DisableUser) {
        return (
            <Alert severity="warning">
                <AlertTitle>Hinweis</AlertTitle>
                Der Bezug von Nutzerzertifikaten ist derzeit deaktiviert!
            </Alert>
        );
    }

    useEffect(() => {
        void load();
    }, [session, session?.user, session?.user?.email, session?.user?.name]);

    const handleClickOpen = () => {
        setOpen(true);
    };

    const handleClose = () => {
        setSelection(undefined);
        setOpen(false);
    };

    const columns: Array<GridColDef> = [
        { field: "serial", headerName: "Serial Number", width: 280 },
        {
            field: "status", width: 150, type: "string", headerName: "Status",
        },
        {
            field: "expires", headerName: "Gültig bis", type: "date", width: 150,
            valueGetter: (_value, row: SmimeCertificate) => toDate(row.expires),
        }, {
            field: "action",
            headerName: "Aktionen",
            sortable: false,
            filterable: false,
            hideable: false,
            flex: 1,
            minWidth: 150,
            renderCell: (params) => {
                const row = (params.row as SmimeCertificate);
                if (row.status !== "Revoked" && row.status !== "Expired") {
                    return <Button variant="outlined" onClick={() => {
                        setSelection(row);
                        handleClickOpen();
                    }} sx={{ px: 1, mx: 1 }} color="warning" startIcon={<DeleteIcon />} key="revoke">Widerrufen</Button>;
                }
                return <></>;
            },
        },
    ];

    return <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}><Typography variant="h1">Ihre Nutzerzertifikate</Typography>
        {(error && <Alert severity="error">{typeof error === "string" ? error : "Ein unerwarteter Fehler ist aufgetreten."}</Alert>) ?? <>
            <div style={{ flex: 1, overflow: "hidden" }}>
                <DataGrid columns={columns}
                    sx={dataGridStyle}
                    paginationModel={pageModel}
                    getRowId={(row: SmimeCertificate) => row.serial}
                    initialState={{
                        sorting: {
                            sortModel: [{ field: "notBefore", sort: "desc" }],
                        },
                    }}
                    slots={{ loadingOverlay: LinearProgress as GridSlots["loadingOverlay"] }}
                    slotProps={{ loadingOverlay: { color: "inherit" } }}
                    loading={loading}
                    localeText={{ ...deDE.components.MuiDataGrid.defaultProps.localeText }}
                    onPaginationModelChange={(newPageModel) => setPageModel(newPageModel)}
                    pageSizeOptions={[5, 15, 25, 50, 100]}
                    pagination rows={certificates}></DataGrid>
            </div>
            <Link href="/user/new">
                <Button id="new" variant="contained" color="success" startIcon={<AddCircleOutlinedIcon />} sx={{ mt: 1, width: "100%" }}>Neues Zertifikat beziehen</Button>
            </Link>
        </>}
        <Dialog open={open} onClose={handleClose}>
            <DialogTitle>Nutzerzertifikat widerrufen</DialogTitle>
            <DialogContent>
                <DialogContentText>
                    Sie möchten das Nutzerzertifikat mit Seriennummer {selection?.serial} widerrufen.

                    Bitte geben Sie einen Grund ein.
                </DialogContentText>
                <TextField
                    inputRef={reason}
                    autoFocus
                    margin="dense"
                    id="reason"
                    label="Grund"
                    fullWidth
                    required
                    onChange={(e) => setNoReason(e.target.value === "")}
                    variant="standard"
                />
            </DialogContent>
            <DialogActions>
                <Button key="cancel" color="inherit" variant="outlined" disabled={revoking} onClick={handleClose}>Abbrechen</Button>
                <Button key="revoke" color="warning" variant="outlined" disabled={revoking || noReason} onClick={() => void revoke()}>Widerrufen {revoking && <CircularProgress size={24} sx={{ color: green[500], position: "absolute", top: "50%", left: "50%", marginTop: "-12px", marginLeft: "-12px" }} />} </Button>
            </DialogActions>
        </Dialog>
    </Box>;
};

export default SmimeCertificates;
