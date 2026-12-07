"use client";

import AddCircleOutlinedIcon from "@mui/icons-material/AddCircleOutlined";
import { Box, Button, TextField } from "@mui/material";
import * as Sentry from "@sentry/nextjs";
import { type Session } from "next-auth";
import { type FormEvent, useState } from "react";

import { CreateKeyRequestSchema } from "@/api/gen/portal/v1/eab_pb";
import { violations } from "@/components/validation";

interface EabCreateFormProps {
    session: Session | null;
    createEABToken: (comment: string) => Promise<void>;
}

/** Describes why the API would refuse the comment, if it would. */
function describeViolation(comment: string): string | undefined {
    const [violation] = violations(CreateKeyRequestSchema, { comment });
    switch (violation?.ruleId) {
        case undefined:
            return undefined;
        case "string.max_len":
            return "Der Kommentar ist zu lang (maximal 255 Zeichen).";
        default:
            return "Der Kommentar darf nur Buchstaben, Ziffern, Leerzeichen und die Zeichen - _ . : enthalten.";
    }
}

const EabCreateForm = ({ session, createEABToken }: EabCreateFormProps) => {
    const [newComment, setNewComment] = useState("");
    const commentError = describeViolation(newComment);

    const handleSubmit = (e: FormEvent<Element>) => {
        e.preventDefault();
        if (newComment && !commentError) {
            createEABToken(newComment).then( () => {
                setNewComment("");
            }).catch( (e: Error) => {
                Sentry.captureException(e);
            });
        }
    };

    return <Box component="form" sx={{ maxWidth: "100%", display: "flex", flexDirection: "column" }} onSubmit={handleSubmit}>
        <TextField
            label="Kommentar (z.B. DNS-Name von Server)"
            value={newComment}
            variant="standard"
            required
            error={commentError !== undefined}
            helperText={commentError}
            onChange={(e) => setNewComment(e.target.value)}
        />
        <Button type="submit" id="new" variant="contained" disabled={!session || commentError !== undefined} color="success" startIcon={<AddCircleOutlinedIcon />} sx={{ mt: 1 }}>
            Erstelle neuen Token
        </Button>
    </Box>;
};

export default EabCreateForm;
