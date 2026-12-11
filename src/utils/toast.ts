import { toast } from "sonner";

import { SessionExpiredError } from "./errors";

export function getErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message) return err.message;
    return fallback;
}

export function toastApiError(err: unknown, fallback: string): void {
    if (err instanceof SessionExpiredError) return;
    toast.error(getErrorMessage(err, fallback));
}

export function deleteWithUndo(
    message: string,
    remove: () => Promise<void>,
    restore: () => Promise<void>,
    onFail: () => void,
    onDone: () => void,
): void {
    void (async () => {
        try {
            await remove();
        } catch (err) {
            onFail();
            toastApiError(err, "Não foi possível excluir");
            return;
        }
        onDone();
        toastWithUndo(message, async () => {
            try {
                await restore();
            } catch (err) {
                onFail();
                toastApiError(err, "Não foi possível desfazer");
                onDone();
                return;
            }
            onDone();
        });
    })();
}

export function toastWithUndo(
    message: string,
    undo: () => Promise<void>,
    commit?: () => Promise<void>,
): void {
    let undone = false;
    let finished = false;

    const commitOnce = () => {
        if (undone || finished) return;
        finished = true;
        if (!commit) return;
        void commit().catch((err) => toastApiError(err, "Não foi possível concluir"));
    };

    toast.success(message, {
        duration: 5000,
        action: {
            label: "Desfazer",
            onClick: () => {
                undone = true;
                finished = true;
                void undo().catch((err) => toastApiError(err, "Não foi possível desfazer"));
            },
        },
        onAutoClose: () => commitOnce(),
        onDismiss: () => commitOnce(),
    });
}
