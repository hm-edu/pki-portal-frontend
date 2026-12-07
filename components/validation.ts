import { create, type DescMessage, type MessageInitShape } from "@bufbuild/protobuf";
import { createValidator, type Violation } from "@bufbuild/protovalidate";
import * as Sentry from "@sentry/nextjs";

const validator = createValidator();

/**
 * Checks a request against the validation rules annotated in the proto
 * definitions of the portal API (see https://protovalidate.com) and returns
 * the violated rules. The backend enforces the very same rules, so forms can
 * reject invalid input without calling the API.
 *
 * The `ruleId` of a violation names the violated rule (e.g. `string.pattern`
 * or `string.max_len`), `message` describes it in English.
 */
export function violations<Desc extends DescMessage>(schema: Desc, request: MessageInitShape<Desc>): Array<Violation> {
    const result = validator.validate(schema, create(schema, request));
    switch (result.kind) {
        case "valid":
            return [];
        case "invalid":
            return result.violations;
        case "error":
            // The rules could not be evaluated. This must not lock the users
            // out: the backend has the final say anyway.
            Sentry.captureException(result.error);
            return [];
    }
}

/** Reports whether a request satisfies the validation rules of the portal API. */
export function isValid<Desc extends DescMessage>(schema: Desc, request: MessageInitShape<Desc>): boolean {
    return violations(schema, request).length === 0;
}
