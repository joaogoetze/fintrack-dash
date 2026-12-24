import { useEffect, useState } from "react";

import type { Wallet } from "../types";

import { getWallets } from "../api/wallets";
import TransferForm from "../components/forms/TransferForm/TransferForm";
import WalletForm from "../components/forms/WalletForm/WalletForm";
import WalletItem from "../components/items/WalletItem/WalletItem";
import DynamicModal from "../components/ui/DynamicModal/DynamicModal";
import ListSkeleton from "../components/ui/ListSkeleton/ListSkeleton";
import PrimaryButton from "../components/ui/PrimaryButton/PrimaryButton";
import ShareChart, { type ShareSlice } from "../components/ui/ShareChart/ShareChart";
import TotalCard from "../components/ui/TotalCard/TotalCard";
import { useAuthStore } from "../stores/authStore";
import { useMemberFilterStore } from "../stores/memberFilterStore";
import { toastApiError } from "../utils/toast";

function Wallets() {
    const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
    const memberId = useMemberFilterStore((state) => state.memberId);
    const [wallets, setWallets] = useState<Wallet[]>([]);
    const [transferWallets, setTransferWallets] = useState<Wallet[]>([]);
    const [total, setTotal] = useState(0);
    const [reloadKey, setReloadKey] = useState(0);
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const scopeKey = `${activeWorkspaceId ?? ""}:${memberId}`;
    const requestKey = `${scopeKey}:${reloadKey}`;
    const loading = loadedKey === null || !loadedKey.startsWith(`${scopeKey}:`);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);


    const [editingWallet, setEditingWallet] = useState<Wallet | undefined>(undefined);
    const walletSlices: ShareSlice[] = wallets
        .filter((wallet) => Number(wallet.balance) !== 0)
        .map((wallet) => ({ label: wallet.name, value: Number(wallet.balance) }))
        .sort((a, b) => b.value - a.value);

    const reload = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;
        Promise.allSettled([getWallets(memberId), getWallets()])
            .then((results) => {
                if (cancelled) return;
                const [filtered, all] = results;
                if (filtered.status === "fulfilled") {
                    setWallets(filtered.value.wallets);
                    setTotal(filtered.value.total);
                } else {
                    toastApiError(filtered.reason, "Erro ao carregar carteiras");
                }
                if (all.status === "fulfilled") {
                    setTransferWallets(all.value.wallets);
                }
                setLoadedKey(requestKey);
            });
        return () => {
            cancelled = true;
        };
    }, [memberId, requestKey]);


    return (
        <div className="page-container">
            <div className="page-header with-total">
                <TotalCard label="Total" value={total} loading={loading} />
                <div className="page-header-actions">
                    {transferWallets.length > 1 && (
                        <PrimaryButton buttonText="Transferir" onClick={() => setIsTransferModalOpen(true)} />
                    )}
                    <PrimaryButton buttonText="+ Carteira" onClick={() => { setEditingWallet(undefined); setIsModalOpen(true); }} />
                </div>
            </div>
            <DynamicModal
                isOpen={isTransferModalOpen}
                onClose={() => setIsTransferModalOpen(false)}
                title="Transferir entre carteiras"
            >
                <TransferForm
                    wallets={transferWallets}
                    onClose={() => setIsTransferModalOpen(false)}
                    onSaved={reload}
                />
            </DynamicModal>
<DynamicModal
    isOpen={isModalOpen}
    onClose={() => setIsModalOpen(false)}
    title={editingWallet ? "Editar carteira" : "Adicionar carteira"}
>
    <WalletForm
        initial={editingWallet}
        onClose={() => setIsModalOpen(false)}
        onSaved={reload}
    />
</DynamicModal>


            {loading ? (
                <ListSkeleton />
            ) : (
                <>
                    {wallets.length > 0 && (
                        <div className="wallets-chart">
                            <ShareChart
                                title="Saldo atual"
                                slices={walletSlices}
                                empty="Nenhuma carteira com saldo"
                                variant="pie"
                                signed
                            />
                        </div>
                    )}
                    {wallets.length > 0 ? (
                        wallets.map(wallet =>
                            <WalletItem
                                key={wallet.id}
                                wallet={wallet}
                                onUpdate={reload}
                                onEdit={(w) => { setEditingWallet(w); setIsModalOpen(true); }}
                            />
                        )
                    ) : (
                        <div className="empty-state">Nenhuma carteira</div>
                    )}
                </>
            )}
        </div>
    );
}

export default Wallets;