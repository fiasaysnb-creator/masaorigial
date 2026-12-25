import React, { useMemo, useState } from 'react';
import { useProjectTransactionsQuery } from '../../../hooks/queries';
import { useExpenseTemplates } from '../../../hooks/useExpenseTemplates';
import { ExtraChargeTemplate, useExtraChargeTemplates } from '../../../hooks/useExtraChargeTemplates';
import { updatePocket as updatePocketRow } from '../../../services/pockets';
import { updateProject as updateProjectRow } from '../../../services/projects';
import { uploadDpProof } from '../../../services/storage';
import { createTransaction as createTransactionRow } from '../../../services/transactions';
import {
    Card,
    CardType,
    Client,
    FinancialPocket,
    Package,
    PaymentStatus,
    Profile,
    Project,
    Transaction,
    TransactionType,
} from '../../../types';
import { appAlert, confirmDialog } from '../../../shared/ui/ConfirmDialog';
import { generateUUID } from '../../../utils/uuid';
import {
    computePaidByProject,
    getClientScopedProjects,
    getClientScopedTransactions,
    resolveProjectPaidAmount,
} from '../utils/clientScope';

export interface ProjectExpenseDraft {
    date: string;
    description: string;
    amount: string;
    category: string;
    sourceId: string;
}

export interface ProjectPaymentDraft {
    amount: string;
    destinationCardId: string;
}

export interface ProjectChargeDraft {
    name: string;
    amount: string;
}

export type ActiveTransactionFormMode = 'payment' | 'expense' | 'charges' | null;

interface UseClientDetailModalParams {
    client: Client | null;
    profile: Profile;
    projects: Project[];
    transactions: Transaction[];
    packages: Package[];
    cards: Card[];
    pockets: FinancialPocket[];
    onRecordPayment: (projectId: string, amount: number, destinationCardId: string, proofUrl?: string) => void | Promise<void>;
    showNotification: (message: string) => void;
    setProjects: React.Dispatch<React.SetStateAction<Project[]>>;
    setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
    setCards: React.Dispatch<React.SetStateAction<Card[]>>;
    setPockets: React.Dispatch<React.SetStateAction<FinancialPocket[]>>;
}

export function useClientDetailModal({
    client,
    profile,
    projects,
    transactions,
    packages,
    cards,
    pockets,
    onRecordPayment,
    showNotification,
    setProjects,
    setTransactions,
    setCards,
    setPockets,
}: UseClientDetailModalParams) {
    const [activeTab, setActiveTab] = useState<'events' | 'payments' | 'invoice' | 'contract'>('events');
    const [newPayments, setNewPayments] = useState<Record<string, ProjectPaymentDraft>>({});
    const [paymentProofFiles, setPaymentProofFiles] = useState<Record<string, File | null>>({});
    const [savingPaymentProjectId, setSavingPaymentProjectId] = useState<string | null>(null);
    const [openCostDetails, setOpenCostDetails] = useState<Record<string, boolean>>({});
    const [newCharge, setNewCharge] = useState<Record<string, ProjectChargeDraft>>({});
    const [transactionFormOpen, setTransactionFormOpen] = useState<Record<string, ActiveTransactionFormMode>>({});
    const [newExpense, setNewExpense] = useState<Record<string, ProjectExpenseDraft>>({});
    const [savingExpenseProjectId, setSavingExpenseProjectId] = useState<string | null>(null);
    const [editingChargeId, setEditingChargeId] = useState<string | null>(null);
    const [editChargeData, setEditChargeData] = useState({ name: '', amount: '' });
    const [selectedAddPkg, setSelectedAddPkg] = useState<Record<string, string>>({});
    const [showManageTemplates, setShowManageTemplates] = useState(false);
    const [showManageExpenseTemplates, setShowManageExpenseTemplates] = useState(false);
    const [contractData, setContractData] = useState<{
      clientName: string;
      clientAddress: string;
      packageName: string;
      packagePrice: number;
      duration: string;
    }>({
      clientName: '',
      clientAddress: '',
      packageName: '',
      packagePrice: 0,
      duration: '',
    });

    const { templates } = useExtraChargeTemplates();
    const { templates: expenseTemplates } = useExpenseTemplates();

    const templateCategories = useMemo(() => {
        const map = new Map<string, ExtraChargeTemplate[]>();
        templates.forEach(t => {
            const existing = map.get(t.category) || [];
            existing.push(t);
            map.set(t.category, existing);
        });
        return Array.from(map.entries());
    }, [templates]);

    const expenseTemplateCategories = useMemo(() => {
        const map = new Map<string, typeof expenseTemplates>();
        expenseTemplates.forEach(t => {
            const existing = map.get(t.category) || [];
            existing.push(t);
            map.set(t.category, existing);
        });
        return Array.from(map.entries());
    }, [expenseTemplates]);

    const packagesByRegion = useMemo(() => {
        const map = new Map<string, Package[]>();
        packages.forEach(pkg => {
            const region = pkg.region || 'Lainnya';
            const existing = map.get(region) || [];
            existing.push(pkg);
            map.set(region, existing);
        });
        return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    }, [packages]);

    const clientProjects = useMemo(
        () => getClientScopedProjects(client, projects),
        [projects, client],
    );

    const clientProjectIds = useMemo(
        () => Array.from(new Set(clientProjects.map(p => p.id))),
        [clientProjects],
    );
    const { data: persistedClientTransactions = [] } = useProjectTransactionsQuery(clientProjectIds);

    const clientTransactions = useMemo(
        () => getClientScopedTransactions(clientProjectIds, persistedClientTransactions, transactions),
        [clientProjectIds, persistedClientTransactions, transactions],
    );

    const clientPaidByProject = useMemo(
        () => computePaidByProject(clientTransactions),
        [clientTransactions],
    );

    const handleNewPaymentChange = (projectId: string, field: 'amount' | 'destinationCardId', value: string) => {
        const current = newPayments[projectId] || { amount: '', destinationCardId: '' };
        setNewPayments(prev => ({ ...prev, [projectId]: { ...current, [field]: value } }));
    };

    const handleNewPaymentSubmit = async (projectId: string) => {
        const paymentData = newPayments[projectId];
        const project = clientProjects.find(p => p.id === projectId);
        if (paymentData && Number(paymentData.amount) > 0 && paymentData.destinationCardId && project) {
            const amount = Number(paymentData.amount);
            const currentPaid = resolveProjectPaidAmount(project, clientPaidByProject);
            if (amount > (project.totalCost - currentPaid)) {
                appAlert('Jumlah pembayaran melebihi sisa pembayaran.');
                return;
            }
            setSavingPaymentProjectId(projectId);
            try {
                const proofFile = paymentProofFiles[projectId];
                const proofUrl = proofFile ? await uploadDpProof(proofFile) : undefined;
                await onRecordPayment(projectId, amount, paymentData.destinationCardId, proofUrl);
                setNewPayments(prev => ({ ...prev, [projectId]: { amount: '', destinationCardId: '' } }));
                setPaymentProofFiles(prev => ({ ...prev, [projectId]: null }));
            } catch (error) {
                console.error('[ClientDetailModal] Failed to upload payment proof:', error);
                showNotification('Gagal mengunggah bukti pembayaran. Pembayaran belum dicatat.');
            } finally {
                setSavingPaymentProjectId(null);
            }
        } else {
            showNotification('Harap isi jumlah dan tujuan pembayaran dengan benar.');
        }
    };

    const handleNewExpenseChange = (
        projectId: string,
        field: 'date' | 'description' | 'amount' | 'category' | 'sourceId',
        value: string,
    ) => {
        const current = newExpense[projectId] || {
            date: new Date().toISOString().slice(0, 10),
            description: '',
            amount: '',
            category: profile.expenseCategories[0] || 'Biaya Acara',
            sourceId: '',
        };
        setNewExpense(prev => ({ ...prev, [projectId]: { ...current, [field]: value } }));
    };

    const handleApplyExpenseTemplate = (projectId: string, templateId: string) => {
        const template = expenseTemplates.find(item => item.id === templateId);
        if (!template) return;
        const current = newExpense[projectId] || {
            date: new Date().toISOString().slice(0, 10),
            description: '',
            amount: '',
            category: profile.expenseCategories[0] || 'Biaya Acara',
            sourceId: '',
        };
        const category = profile.expenseCategories.includes(template.category)
            ? template.category
            : current.category;
        setNewExpense(prev => ({
            ...prev,
            [projectId]: {
                ...current,
                description: template.name,
                category,
                amount: template.defaultAmount > 0 ? String(template.defaultAmount) : '',
            },
        }));
    };

    const handleNewExpenseSubmit = async (projectId: string) => {
        const project = clientProjects.find(item => item.id === projectId);
        const draft = newExpense[projectId];
        const amount = Number(draft?.amount);
        const selectedPocket = draft?.sourceId.startsWith('pocket-')
            ? pockets.find(item => item.id === draft.sourceId.slice('pocket-'.length))
            : undefined;
        const selectedCard = draft?.sourceId.startsWith('card-')
            ? cards.find(item => item.id === draft.sourceId.slice('card-'.length))
            : selectedPocket?.sourceCardId
                ? cards.find(item => item.id === selectedPocket.sourceCardId)
                : undefined;

        if (!project || !draft || !draft.date || !draft.description.trim() || !draft.category || !Number.isFinite(amount) || amount <= 0) {
            showNotification('Lengkapi tanggal, deskripsi, kategori, dan jumlah pengeluaran.');
            return;
        }
        if (!selectedCard && !selectedPocket) {
            showNotification('Pilih sumber dana yang tersedia.');
            return;
        }
        if (selectedPocket && selectedPocket.amount < amount) {
            showNotification(`Saldo kantong ${selectedPocket.name} tidak mencukupi.`);
            return;
        }
        if (selectedPocket?.sourceCardId && !selectedCard) {
            showNotification('Kartu sumber untuk kantong ini tidak ditemukan.');
            return;
        }
        if (selectedCard && selectedCard.balance < amount) {
            showNotification(`Saldo ${selectedCard.bankName} tidak mencukupi.`);
            return;
        }

        setSavingExpenseProjectId(projectId);
        let pocketBalanceUpdated = false;
        try {
            if (selectedPocket) {
                await updatePocketRow(selectedPocket.id, { amount: selectedPocket.amount - amount });
                pocketBalanceUpdated = true;
            }

            const createdTransaction = await createTransactionRow({
                date: draft.date,
                description: draft.description.trim(),
                amount,
                type: TransactionType.EXPENSE,
                projectId: project.id,
                category: draft.category,
                method: selectedCard?.cardType === CardType.TUNAI ? 'Tunai' : selectedPocket ? 'Sistem' : 'Kartu',
                cardId: selectedCard?.id,
                pocketId: selectedPocket?.id,
            });

            setTransactions(prev => [createdTransaction, ...prev.filter(item => item.id !== createdTransaction.id)]
                .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime()));
            if (selectedCard) {
                setCards(prev => prev.map(card => card.id === selectedCard.id
                    ? { ...card, balance: card.balance - amount }
                    : card));
            }
            if (selectedPocket) {
                setPockets(prev => prev.map(pocket => pocket.id === selectedPocket.id
                    ? { ...pocket, amount: pocket.amount - amount }
                    : pocket));
            }
            setNewExpense(prev => ({
                ...prev,
                [projectId]: {
                    date: new Date().toISOString().slice(0, 10),
                    description: '',
                    amount: '',
                    category: profile.expenseCategories[0] || 'Biaya Acara',
                    sourceId: '',
                },
            }));
            setTransactionFormOpen(prev => ({ ...prev, [projectId]: null }));
            showNotification('Pengeluaran acara berhasil dicatat.');
        } catch (error) {
            console.error('[ClientDetailModal] Failed to record project expense:', error);
            if (pocketBalanceUpdated && selectedPocket) {
                try {
                    await updatePocketRow(selectedPocket.id, { amount: selectedPocket.amount });
                } catch (rollbackError) {
                    console.error('[ClientDetailModal] Failed to restore pocket balance:', rollbackError);
                }
            }
            showNotification('Pengeluaran gagal dicatat. Periksa sumber dana lalu coba lagi.');
        } finally {
            setSavingExpenseProjectId(null);
        }
    };

    const handleNewChargeChange = (projectId: string, field: 'name' | 'amount', value: string) => {
        const current = newCharge[projectId] || { name: '', amount: '' };
        setNewCharge(prev => ({ ...prev, [projectId]: { ...current, [field]: value } }));
    };

    const handleApplyTemplate = (projectId: string, template: { name: string; defaultAmount: number }) => {
        setNewCharge(prev => ({
            ...prev,
            [projectId]: { name: template.name, amount: String(template.defaultAmount) },
        }));
    };

    const handleSetZeroAmount = (projectId: string) => {
        const current = newCharge[projectId] || { name: '', amount: '' };
        setNewCharge(prev => ({ ...prev, [projectId]: { ...current, amount: '0' } }));
    };

    const handleNewChargeSubmit = async (projectId: string) => {
        const chargeData = newCharge[projectId];
        const project = clientProjects.find(p => p.id === projectId);
        const rawAmount = chargeData?.amount !== undefined ? chargeData.amount.trim() : '';
        const amount = rawAmount === '' ? 0 : Number(rawAmount);

        if (chargeData && chargeData.name.trim() && !isNaN(amount) && amount >= 0 && project) {
            const newCustomCost = { id: `custom-${generateUUID()}`, description: chargeData.name.trim(), amount };
            const updatedCustomCosts = [...(project.customCosts || []), newCustomCost];
            const newTotalCost = project.totalCost + amount;
            const currentPaid = resolveProjectPaidAmount(project, clientPaidByProject);
            const remaining = newTotalCost - currentPaid;
            const newPaymentStatus = remaining <= 0
                ? PaymentStatus.LUNAS
                : (currentPaid > 0 ? PaymentStatus.DP_TERBAYAR : PaymentStatus.BELUM_BAYAR);
            try {
                await updateProjectRow(projectId, { customCosts: updatedCustomCosts, totalCost: newTotalCost, paymentStatus: newPaymentStatus });
                setProjects(prev => prev.map(p => p.id === projectId ? { ...p, customCosts: updatedCustomCosts, totalCost: newTotalCost, paymentStatus: newPaymentStatus } : p));
                setNewCharge(prev => ({ ...prev, [projectId]: { name: '', amount: '' } }));
                showNotification(
                    amount === 0
                        ? 'Biaya tambahan (Rp 0 / Gratis) berhasil ditambahkan.'
                        : 'Biaya tambahan berhasil ditambahkan.',
                );
            } catch (err) {
                console.error('Gagal menambahkan biaya tambahan:', err);
                showNotification('Gagal menambahkan biaya tambahan.');
            }
        } else {
            showNotification('Harap isi nama biaya dengan benar (jumlah biaya minimal Rp 0).');
        }
    };

    const handleAddAdditionalPackage = async (projectId: string, packageId: string) => {
        const project = clientProjects.find(p => p.id === projectId);
        const pkg = packages.find(p => p.id === packageId);
        if (!project || !pkg) return;

        const newAdditionalPackage = { id: pkg.id, name: pkg.name, price: pkg.price };
        const updatedAdditionalPackages = [...(project.additionalPackages || []), newAdditionalPackage];
        const newTotalCost = project.totalCost + pkg.price;
        const remaining = newTotalCost - project.amountPaid;
        const newPaymentStatus = remaining <= 0
            ? PaymentStatus.LUNAS
            : (project.amountPaid > 0 ? PaymentStatus.DP_TERBAYAR : PaymentStatus.BELUM_BAYAR);

        try {
            await updateProjectRow(projectId, { additionalPackages: updatedAdditionalPackages, totalCost: newTotalCost, paymentStatus: newPaymentStatus });
            setProjects(prev => prev.map(p => p.id === projectId ? { ...p, additionalPackages: updatedAdditionalPackages, totalCost: newTotalCost, paymentStatus: newPaymentStatus } : p));
            showNotification('Package Tambahan berhasil ditambahkan.');
        } catch (err) {
            console.error('Gagal menambahkan package tambahan:', err);
            showNotification('Gagal menambahkan package tambahan.');
        }
    };

    const handleDeleteAdditionalPackage = async (projectId: string, packageIndex: number) => {
        if (!(await confirmDialog('Hapus package tambahan ini?'))) return;
        const project = clientProjects.find(p => p.id === projectId);
        if (!project || !project.additionalPackages) return;

        const packageToDelete = project.additionalPackages[packageIndex];
        if (!packageToDelete) return;

        const updatedAdditionalPackages = [...project.additionalPackages];
        updatedAdditionalPackages.splice(packageIndex, 1);

        const newTotalCost = project.totalCost - (packageToDelete.price || 0);
        const remaining = newTotalCost - project.amountPaid;
        const newPaymentStatus = remaining <= 0
            ? PaymentStatus.LUNAS
            : (project.amountPaid > 0 ? PaymentStatus.DP_TERBAYAR : PaymentStatus.BELUM_BAYAR);

        try {
            await updateProjectRow(projectId, { additionalPackages: updatedAdditionalPackages, totalCost: newTotalCost, paymentStatus: newPaymentStatus });
            setProjects(prev => prev.map(p => p.id === projectId ? { ...p, additionalPackages: updatedAdditionalPackages, totalCost: newTotalCost, paymentStatus: newPaymentStatus } : p));
            showNotification('Package Tambahan berhasil dihapus.');
        } catch (err) {
            console.error('Gagal menghapus package tambahan:', err);
            showNotification('Gagal menghapus package tambahan.');
        }
    };

    const handleDeleteCharge = async (projectId: string, chargeId: string) => {
        if (!(await confirmDialog('Hapus biaya tambahan ini?'))) return;
        const project = clientProjects.find(p => p.id === projectId);
        if (!project?.customCosts) return;
        const chargeToDelete = project.customCosts.find(c => c.id === chargeId);
        if (!chargeToDelete) return;
        const updatedCustomCosts = project.customCosts.filter(c => c.id !== chargeId);
        const newTotalCost = project.totalCost - chargeToDelete.amount;
        const remaining = newTotalCost - project.amountPaid;
        const newPaymentStatus = remaining <= 0
            ? PaymentStatus.LUNAS
            : (project.amountPaid > 0 ? PaymentStatus.DP_TERBAYAR : PaymentStatus.BELUM_BAYAR);
        try {
            await updateProjectRow(projectId, { customCosts: updatedCustomCosts, totalCost: newTotalCost, paymentStatus: newPaymentStatus });
            setProjects(prev => prev.map(p => p.id === projectId ? { ...p, customCosts: updatedCustomCosts, totalCost: newTotalCost, paymentStatus: newPaymentStatus } : p));
            showNotification('Biaya tambahan berhasil dihapus.');
        } catch (err) {
            console.error('Gagal menghapus biaya tambahan:', err);
            showNotification('Gagal menghapus biaya tambahan.');
        }
    };

    const handleStartEditCharge = (charge: { id: string; description: string; amount: number }) => {
        setEditingChargeId(charge.id);
        setEditChargeData({ name: charge.description, amount: String(charge.amount) });
    };

    const handleSaveEditCharge = async (projectId: string) => {
        const project = clientProjects.find(p => p.id === projectId);
        if (!project?.customCosts || !editingChargeId) return;
        const chargeToUpdate = project.customCosts.find(c => c.id === editingChargeId);
        if (!chargeToUpdate) return;
        const rawAmount = editChargeData.amount.trim();
        const newAmount = rawAmount === '' ? 0 : Number(rawAmount);
        const name = editChargeData.name.trim();
        if (!name || isNaN(newAmount) || newAmount < 0) {
            showNotification('Harap isi nama dan jumlah biaya dengan benar (minimal Rp 0).');
            return;
        }
        const diff = newAmount - chargeToUpdate.amount;
        const updatedCustomCosts = project.customCosts.map(c => c.id === editingChargeId ? { ...c, description: name, amount: newAmount } : c);
        const newTotalCost = project.totalCost + diff;
        const remaining = newTotalCost - project.amountPaid;
        const newPaymentStatus = remaining <= 0
            ? PaymentStatus.LUNAS
            : (project.amountPaid > 0 ? PaymentStatus.DP_TERBAYAR : PaymentStatus.BELUM_BAYAR);
        try {
            await updateProjectRow(projectId, { customCosts: updatedCustomCosts, totalCost: newTotalCost, paymentStatus: newPaymentStatus });
            setProjects(prev => prev.map(p => p.id === projectId ? { ...p, customCosts: updatedCustomCosts, totalCost: newTotalCost, paymentStatus: newPaymentStatus } : p));
            setEditingChargeId(null);
            showNotification('Biaya tambahan berhasil diperbarui.');
        } catch (err) {
            console.error('Gagal update biaya tambahan:', err);
            showNotification('Gagal memperbarui biaya tambahan.');
        }
    };

    return {
        activeTab,
        setActiveTab,
        newPayments,
        paymentProofFiles,
        setPaymentProofFiles,
        savingPaymentProjectId,
        openCostDetails,
        setOpenCostDetails,
        newCharge,
        transactionFormOpen,
        setTransactionFormOpen,
        newExpense,
        setNewExpense,
        savingExpenseProjectId,
        editingChargeId,
        setEditingChargeId,
        editChargeData,
        setEditChargeData,
        selectedAddPkg,
        setSelectedAddPkg,
        showManageTemplates,
        setShowManageTemplates,
        showManageExpenseTemplates,
        setShowManageExpenseTemplates,
        templates,
        templateCategories,
        expenseTemplateCategories,
        packagesByRegion,
        clientProjects,
        clientTransactions,
        clientPaidByProject,
        handleNewPaymentChange,
        handleNewPaymentSubmit,
        handleNewExpenseChange,
        handleApplyExpenseTemplate,
        handleNewExpenseSubmit,
        handleNewChargeChange,
        handleApplyTemplate,
        handleSetZeroAmount,
        handleNewChargeSubmit,
        handleAddAdditionalPackage,
        handleDeleteAdditionalPackage,
        handleDeleteCharge,
        handleStartEditCharge,
        handleSaveEditCharge,
        contractData,
        setContractData,
    };
}
