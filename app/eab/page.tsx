"use client";

import DeleteIcon from "@mui/icons-material/Delete";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Typography from "@mui/material/Typography";
import { DataGrid, type GridColDef, type GridRowSelectionModel, type GridSlots } from "@mui/x-data-grid";
import { deDE } from "@mui/x-data-grid/locales";
import * as Sentry from "@sentry/nextjs";
import { useSession } from "next-auth/react";
import { type FormEvent, useEffect, useState } from "react";

import { type ExternalAccountKey } from "@/api/gen/portal/v1/eab_pb";
import EabCreateForm from "@/app/eab/EabCreateForm";
import EabDeleteDialog from "@/app/eab/EabDeleteDialog";
import EabTokenDetails from "@/app/eab/EabTokenDetails";
import { eabClient } from "@/components/api";
import { Config } from "@/components/config";
import { dataGridStyle } from "@/components/theme";

const EabTokens = () => {
    const [tokens, setTokens] = useState<Array<ExternalAccountKey>>([]);
    const [selected, setSelected] = useState<GridRowSelectionModel>({ type: "include", ids: new Set() });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | boolean | undefined>(undefined);
    const [toDelete, setDelete] = useState<ExternalAccountKey | undefined>(undefined);
    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 50 });

    const { data: session, status } = useSession();

    async function loadTokens() {
        try {
            const response = await eabClient(session?.accessToken).listKeys({});
            setTokens(response.keys);
            setLoading(false);
        } catch (error) {
            Sentry.captureException(error);
            setLoading(false);
            setError(true);
        }
    }

    async function createEABToken(comment: string) {
        try {
            await eabClient(session?.accessToken).createKey({ comment });
            await loadTokens();
        } catch (error) {
            Sentry.captureException(error);
        }
    }

    let deleteModal = <></>;

    if (toDelete && session?.accessToken) {
        deleteModal = <EabDeleteDialog initOpen={true} accessToken={session?.accessToken} id={toDelete.id} callback={(success) => {
            setDelete(undefined);
            if (success) {
                void loadTokens();
            }
        }} />;
    }

    const columns: Array<GridColDef> = [
        { field: "id", headerName: "ID", width: 280 },
        { field: "comment", headerName: "Kommentar", width: 280 },
        { field: "keyBytes", headerName: "HMAC", width: 280 },
        {
            field: "boundAt", headerName: "Bereits verwendet?", type: "boolean", width: 150,
            valueGetter: (value) => {
                return value != null || value != undefined;
            },
        }, {
            field: "action",
            headerName: "Aktionen",
            sortable: false,
            filterable: false,
            hideable: false,
            flex: 1,
            minWidth: 150,
            renderCell: (params) => {
                const remove = (event: FormEvent<Element>) => {
                    event.stopPropagation();
                    event.preventDefault();
                    const row = params.row as ExternalAccountKey;

                    setDelete(row);
                };
                return <Button color="warning" sx={{ px: 1, mx: 1 }} variant="outlined" startIcon={<DeleteIcon />} onClick={remove}>Löschen</Button>;
            },
        },
    ];

    function selection() {
        if (selected && selected.ids.size > 0) {
            const token = tokens.find((token) => token.id && selected.ids.has(token.id));
            return <EabTokenDetails token={token} />;
        }
        return <></>;
    }

    if (Config.DisableAcme) {
        return (
            <Alert severity="warning">
                <AlertTitle>Hinweis</AlertTitle>
                    Die Verwendung von ACME Tokens ist derzeit deaktiviert!
            </Alert>
        );
    }

    // eslint-disable-next-line react-hooks/rules-of-hooks
    useEffect(() => {
        if (session && status == "authenticated") {
            Sentry.setUser({ email: session?.user?.email?? "" });
            void loadTokens();
        }
    }, [session, session?.user, session?.user?.email, session?.user?.name]);

    if (status == "unauthenticated") {
        return <Alert severity="error">Bitte melden Sie sich an!</Alert>;
    }

    return <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}><Typography variant="h1">Ihre ACME Tokens</Typography>
        {(error && <Alert severity="error">{typeof error === "string" ? error : "Ein unerwarteter Fehler ist aufgetreten."}</Alert>) ?? <>
            <div style={{ flex: 1, overflow: "hidden" }}>
                <DataGrid columns={columns}
                    sx={dataGridStyle}
                    initialState={{
                        columns: {
                            columnVisibilityModel: {
                                keyBytes: false,
                            },
                        },
                    }}
                    paginationModel={paginationModel}
                    slots={{ loadingOverlay: LinearProgress as GridSlots["loadingOverlay"] }}
                    slotProps={{ loadingOverlay: { color: "inherit" } }}
                    loading={loading}
                    onRowSelectionModelChange={(event) => { setSelected(event); }}
                    localeText={{ ...deDE.components.MuiDataGrid.defaultProps.localeText }}
                    rowSelectionModel={selected}
                    onPaginationModelChange={(newPaginationModel) => setPaginationModel(newPaginationModel)}
                    pageSizeOptions={[5, 15, 25, 50, 100]}
                    pagination rows={tokens} />
            </div>
            {selection()}
            {deleteModal}
            <EabCreateForm session={session} createEABToken={createEABToken} />
        </>}
    </Box>;
};

export default EabTokens;
