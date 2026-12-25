import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
    PlusIcon,
    DownloadIcon,
} from '../../constants';
import { ClientsSectionKey, ClientsSectionTabs } from './ClientsSectionTabs';
import {
    Client,
    Project,
    Package,
    AddOn,
    Transaction,
    Profile,
    NavigationAction,
    Card,
    FinancialPocket,
    ViewType,
    ClientFeedback,
    PromoCode,
    Notification,
} from '../../types';
import Modal from '../../shared/ui/Modal';
import ClientForm from '../../features/clients/components/ClientForm';
import ClientDetailModal from '../../features/clients/components/ClientDetailModal';
import BillingChatModal from '../../features/clients/components/BillingChatModal';
import ClientAnalyticsView from '../../features/clients/components/ClientAnalyticsView';
import { useClients } from '../../features/clients/hooks/useClients';
import { useClientsPageViews } from '../../features/clients/hooks/useClientsPageViews';
import { ensureOnlineOrNotify } from '../../features/clients/utils/clientHelpers';
import { getClientScopedProjects } from '../../features/clients/utils/clientScope';
import { buildClientsReportPdfInput } from '../../features/clients/utils/clientReportPdfInput';
import { deleteProject as deleteProjectRow, updateProject as updateProjectInDb } from '../../services/projects';
import { updateTransaction as updateTransactionInDb } from '../../services/transactions';
import { toPublicNameSlug } from '../../utils/publicRouting';

import ClientStatsCards, { StatModalType } from '../../features/clients/components/ClientStatsCards';
import ClientFilterBar from '../../features/clients/components/ClientFilterBar';
import { ClientTableView, ClientTabType } from '../../features/clients/components/ClientTableView';
import ClientDuesView from '../../features/clients/components/ClientDuesView';
import ClientFinanceRecapView from '../../features/clients/components/ClientFinanceRecapView';
import ClientDocumentModal from '../../features/clients/components/ClientDocumentModal';
import ClientTransactionEditModal from '../../features/clients/components/ClientTransactionEditModal';
import ClientQrShareModals from '../../features/clients/components/ClientQrShareModals';

import { useClientDocumentActions, DocumentToView } from '../../features/clients/hooks/useClientDocumentActions';
import { useClientPaymentOperations } from '../../features/clients/hooks/useClientPaymentOperations';
import { useClientFormHandler } from '../../features/clients/hooks/useClientFormHandler';
import { buildReportPdf } from '../../shared/utils/reportPdf';
import PdfPreviewModal from '../../shared/ui/PdfPreviewModal';
import { confirmDialog } from '../../shared/ui/ConfirmDialog';

interface ClientsProps {
    clients: Client[];
    setClients: React.Dispatch<React.SetStateAction<Client[]>>;
    projects: Project[];
    setProjects: React.Dispatch<React.SetStateAction<Project[]>>;
    packages: Package[];
    addOns: AddOn[];
    transactions: Transaction[];
    setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
    userProfile: Profile;
    showNotification: (message: string) => void;
    initialAction: NavigationAction | null;
    setInitialAction: (action: NavigationAction | null) => void;
    cards: Card[];
    setCards: React.Dispatch<React.SetStateAction<Card[]>>;
    pockets: FinancialPocket[];
    setPockets: React.Dispatch<React.SetStateAction<FinancialPocket[]>>;
    handleNavigation: (view: ViewType, action: NavigationAction) => void;
    clientFeedback: ClientFeedback[];
    promoCodes: PromoCode[];
    setPromoCodes: React.Dispatch<React.SetStateAction<PromoCode[]>>;
    onSignInvoice: (projectId: string, signatureDataUrl: string) => void;
    onSignTransaction: (transactionId: string, signatureDataUrl: string) => void;
    onRecordPayment: (projectId: string, amount: number, destinationCardId: string, proofUrl?: string) => Promise<void>;
    addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'isRead'>) => void;
    totals: {
        projects: number;
        activeProjects: number;
        clients: number;
        activeClients: number;
        leads: number;
        discussionLeads: number;
        followUpLeads: number;
        transactions: number;
        revenue: number;
        expense: number;
    };
}

export const Clients: React.FC<ClientsProps> = ({
    clients,
    setClients,
    projects,
    setProjects,
    packages,
    addOns,
    transactions,
    setTransactions,
    userProfile,
    showNotification,
    initialAction,
    setInitialAction,
    cards,
    setCards,
    pockets,
    setPockets,
    handleNavigation,
    promoCodes,
    setPromoCodes,
    onSignInvoice,
    onSignTransaction,
    addNotification,
    totals,
}) => {
    const {
        searchTerm,
        setSearchTerm,
        statusFilter,
        setStatusFilter,
        monthFilter,
        setMonthFilter,
        dateFrom,
        setDateFrom,
        dateTo,
        setDateTo,
        allClientData,
        filteredClientData,
        clientStats,
        handleDeleteClient,
    } = useClients(
        clients,
        setClients,
        projects,
        setProjects,
        transactions,
        setTransactions,
        showNotification,
        cards,
        setCards,
        totals
    );

    const [activeViewSection, setActiveViewSection] = useState<ClientsSectionKey>('clients');
    const [clientTab, setClientTab] = useState<ClientTabType>('all');
    const [activeStatModal, setActiveStatModal] = useState<StatModalType>(null);
    const [showAllDues, setShowAllDues] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [showPdfPreviewModal, setShowPdfPreviewModal] = useState(false);

    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [clientForDetail, setClientForDetail] = useState<Client | null>(null);
    const [billingChatModal, setBillingChatModal] = useState<Client | null>(null);
    const [documentToView, setDocumentToView] = useState<DocumentToView | null>(null);

    const [qrModalContent, setQrModalContent] = useState<{
        title: string;
        url: string;
        clientName?: string;
        clientPhone?: string;
    } | null>(null);
    const [sharePreview, setSharePreview] = useState<{
        title: string;
        message: string;
        phone?: string;
    } | null>(null);

    const {
        isSignatureModalOpen,
        setIsSignatureModalOpen,
        handleSaveSignature,
        handleRemoveSignature,
        handleShareDocumentWA,
        handleDownloadPDF,
    } = useClientDocumentActions({
        documentToView,
        clientForDetail,
        userProfile,
        projects,
        transactions,
        packages,
        showNotification,
        onSignInvoice,
        onSignTransaction,
        onRemoveInvoiceSignature: async (projectId) => {
            setProjects(prev =>
                prev.map(p => (p.id === projectId ? { ...p, invoiceSignature: undefined } : p)),
            );
            try {
                await updateProjectInDb(projectId, { invoiceSignature: '' });
            } catch (e) {
                console.warn('[ClientsPage] Failed to remove invoice signature:', e);
            }
        },
        onRemoveTransactionSignature: async (txId) => {
            setTransactions(prev =>
                prev.map(t => (t.id === txId ? { ...t, vendorSignature: undefined } : t)),
            );
            try {
                await updateTransactionInDb(txId, { vendorSignature: null });
            } catch (e) {
                console.warn('[ClientsPage] Failed to remove transaction signature:', e);
            }
        },
        setSharePreview,
    });

    const {
        isTransactionEditModalOpen,
        setIsTransactionEditModalOpen,
        txFormData,
        setTxFormData,
        handleOpenEditTransaction,
        handleUpdateTransaction,
        handleRecordPayment,
    } = useClientPaymentOperations({
        projects,
        setProjects,
        transactions,
        setTransactions,
        cards,
        setCards,
        showNotification,
        addNotification,
        documentToView,
        setDocumentToView,
    });

    const {
        isModalOpen,
        modalMode,
        selectedClient,
        formData,
        setFormData,
        handleOpenModal,
        handleCloseModal,
        handleFormChange,
        handleFormSubmit,
    } = useClientFormHandler({
        clients,
        setClients,
        projects,
        setProjects,
        packages,
        addOns,
        transactions,
        setTransactions,
        cards,
        setCards,
        promoCodes,
        setPromoCodes,
        userProfile,
        showNotification,
        clientForDetail,
        setClientForDetail,
        documentToView,
        setDocumentToView,
        setIsSignatureModalOpen,
    });

    useEffect(() => {
        if (initialAction && initialAction.type === 'VIEW_CLIENT_DETAILS' && initialAction.id) {
            const clientToView = clients.find(c => c.id === initialAction.id);
            if (clientToView) {
                setClientForDetail(clientToView);
                setIsDetailModalOpen(true);
            }
            setInitialAction(null);
        } else if (initialAction && initialAction.type === 'EDIT_CLIENT' && initialAction.id) {
            const clientToEdit = clients.find(c => c.id === initialAction.id);
            if (clientToEdit) {
                const clientSummary = allClientData.find(c => c.id === clientToEdit.id);
                const clientProj =
                    projects.find(p => p.clientId === clientToEdit.id) ||
                    clientSummary?.mostRecentProject ||
                    undefined;
                handleOpenModal('edit', clientToEdit, clientProj);
            }
            setInitialAction(null);
        }
    }, [initialAction, clients, projects, allClientData, setInitialAction, handleOpenModal]);

    const exportContext = useMemo(
        () => ({ companyName: userProfile.companyName }),
        [userProfile.companyName],
    );

    const handleDownloadExcel = async () => {
        if (isExporting) return;
        setIsExporting(true);
        try {
            const { exportClientsToExcel } = await import('../../features/clients/utils/clientExport');
            await exportClientsToExcel(filteredClientData, transactions, exportContext);
        } catch (error) {
            console.error('[ClientsPage] Gagal membuat file Excel:', error);
            showNotification('Gagal membuat file Excel. Silakan coba lagi.');
        } finally {
            setIsExporting(false);
        }
    };

    const handleOpenPdfPreview = useCallback(() => {
        setShowPdfPreviewModal(true);
    }, []);

    const handleGeneratePdfBlob = useCallback(async () => {
        const input = buildClientsReportPdfInput({
            filteredClientData,
            transactions,
            packages,
            userProfile,
            monthFilter: '',
        });
        const doc = await buildReportPdf(input);
        const blob = doc.output('blob');
        const blobUrl = URL.createObjectURL(blob);
        return { blobUrl, filename: input.filename };
    }, [filteredClientData, transactions, packages, userProfile]);

    const handleOpenQrModal = (client: Client) => {
        const path = window.location.pathname.replace(/index\.html$/, '');
        const url = `${window.location.origin}${path}#/portal/${toPublicNameSlug(client.name)}`;
        setQrModalContent({
            title: `Portal QR Code untuk ${client.name}`,
            url,
            clientName: client.name,
            clientPhone: client.whatsapp || client.phone,
        });
    };

    const {
        clientsWithDues,
        currentMonthEvents,
        clientStatusDonutData,
        newClientsChartData,
    } = useClientsPageViews(clients, allClientData, filteredClientData, monthFilter);

    const handleDeleteProject = async (projectId: string) => {
        if (
            !(await confirmDialog(
                'Hapus Acara Pernikahan ini? Semua transaksi terkait akan tetap ada, tetapi tidak lagi terhubung ke Acara Pernikahan. Lanjutkan?',
            ))
        )
            return;

        if (!ensureOnlineOrNotify(showNotification)) return;
        const success = await deleteProjectRow(projectId);
        if (success) {
            setProjects(prev => prev.filter(p => p.id !== projectId));
            showNotification('Acara Pernikahan berhasil dihapus.');
        } else {
            showNotification(
                !navigator.onLine
                    ? 'Harus online untuk melakukan perubahan'
                    : 'Gagal menghapus Acara Pernikahan di database. Coba lagi.',
            );
        }
    };

    const handleEditDocument = () => {
        if (!documentToView) return;
        if (documentToView.type === 'invoice') {
            const proj = documentToView.project;
            setDocumentToView(null);
            handleNavigation(ViewType.INVOICES, { type: 'openInvoice', id: proj.id });
        } else if (documentToView.type === 'receipt') {
            handleOpenEditTransaction(documentToView.transaction);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row w-full sm:w-auto items-stretch sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-[#2A3547] tracking-tight">Data Pengantin</h2>
                    <p className="text-xs text-[#5A6A85] mt-0.5">Kelola seluruh data calon pengantin, pembayaran, dan acara pernikahan</p>
                </div>
                <div className="flex flex-wrap sm:flex-row items-center justify-end gap-2 sm:gap-3">
                    <button
                        onClick={handleOpenPdfPreview}
                        className="w-auto max-w-full min-h-[44px] bg-white hover:bg-[#F4F6F9] text-[#2A3547] font-bold px-3 sm:px-4 py-2.5 rounded-xl border border-[#EAEFF4] inline-flex items-center justify-center gap-2 text-xs sm:text-sm transition-all"
                    >
                        <DownloadIcon className="w-5 h-5 flex-shrink-0" />
                        Unduh PDF
                    </button>
                    <button
                        onClick={() => handleOpenModal('add')}
                        className="w-auto max-w-full min-h-[44px] bg-[#5D87FF] hover:bg-[#4871e3] text-white font-bold px-3 sm:px-4 py-2.5 rounded-xl shadow-[0_4px_12px_rgba(93,135,255,0.25)] inline-flex items-center justify-center gap-2 text-xs sm:text-sm transition-all"
                    >
                        <PlusIcon className="w-5 h-5 flex-shrink-0" /> Tambah Pengantin
                    </button>
                </div>
            </div>

            <ClientStatsCards
                clientStats={clientStats}
                activeStatModal={activeStatModal}
                setActiveStatModal={setActiveStatModal}
                clients={clients}
                projects={projects}
            />

            <ClientsSectionTabs
                activeViewSection={activeViewSection}
                onSelectSection={setActiveViewSection}
                totalClients={clientStats.totalClients}
                duesCount={clientsWithDues.length}
                projectsCount={projects.length}
            />

            {activeViewSection === 'analytics' && (
                <ClientAnalyticsView
                    clientStatusDonutData={clientStatusDonutData}
                    newClientsChartData={newClientsChartData}
                />
            )}

            {activeViewSection === 'dues' && (
                <ClientDuesView
                    clientsWithDues={clientsWithDues}
                    monthFilter={monthFilter}
                    setMonthFilter={setMonthFilter}
                    showAllDues={showAllDues}
                    setShowAllDues={setShowAllDues}
                    onBillingClick={client => setBillingChatModal(client)}
                />
            )}

            {activeViewSection === 'finance-recap' && (
                <ClientFinanceRecapView
                    clients={clients}
                    projects={projects}
                    transactions={transactions}
                />
            )}

            {activeViewSection === 'clients' && (
                <>
                    <ClientFilterBar
                        searchTerm={searchTerm}
                        setSearchTerm={setSearchTerm}
                        dateFrom={dateFrom}
                        setDateFrom={setDateFrom}
                        dateTo={dateTo}
                        setDateTo={setDateTo}
                        statusFilter={statusFilter}
                        setStatusFilter={setStatusFilter}
                        onDownloadExcel={handleDownloadExcel}
                        isExporting={isExporting}
                    />

                    <ClientTableView
                        clientTab={clientTab}
                        setClientTab={setClientTab}
                        filteredClientData={filteredClientData}
                        currentMonthEvents={currentMonthEvents}
                        onViewDetail={(client: Client) => {
                            setClientForDetail(client);
                            setIsDetailModalOpen(true);
                        }}
                        onEditClient={(client: Client, project?: Project) => handleOpenModal('edit', client, project)}
                        onDeleteClient={handleDeleteClient}
                        onAddProject={(client: Client) => handleOpenModal('add', client)}
                    />
                </>
            )}

            <Modal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                title={
                    modalMode === 'add'
                        ? selectedClient
                            ? 'Tambah Acara Pernikahan Baru'
                            : 'Tambah Pengantin & Acara Pernikahan Baru'
                        : 'Edit Pengantin & Acara Pernikahan'
                }
                size="4xl"
            >
                <ClientForm
                    formData={formData}
                    setFormData={setFormData}
                    handleFormChange={handleFormChange}
                    handleFormSubmit={handleFormSubmit}
                    handleCloseModal={handleCloseModal}
                    packages={packages}
                    addOns={addOns}
                    userProfile={userProfile}
                    modalMode={modalMode}
                    cards={cards}
                    promoCodes={promoCodes}
                />
            </Modal>

            <Modal
                isOpen={isDetailModalOpen}
                onClose={() => setIsDetailModalOpen(false)}
                title={`Detail Pengantin: ${clientForDetail?.name}`}
                size="4xl"
            >
                <ClientDetailModal
                    client={clientForDetail}
                    profile={userProfile}
                    projects={projects}
                    transactions={transactions}
                    packages={packages}
                    addOns={addOns}
                    onClose={() => setIsDetailModalOpen(false)}
                    onEditClient={client => {
                        const mostRecent = getClientScopedProjects(client, projects)[0];
                        handleOpenModal('edit', client, mostRecent);
                    }}
                    onDeleteClient={handleDeleteClient}
                    onViewReceipt={tx => setDocumentToView({ type: 'receipt', transaction: tx })}
                    onViewInvoice={proj => setDocumentToView({ type: 'invoice', project: proj })}
                    handleNavigation={handleNavigation}
                    onRecordPayment={handleRecordPayment}
                    cards={cards}
                    onSharePortal={handleOpenQrModal}
                    onDeleteProject={handleDeleteProject}
                    showNotification={showNotification}
                    setProjects={setProjects}
                    setTransactions={setTransactions}
                    setCards={setCards}
                    pockets={pockets}
                    setPockets={setPockets}
                />
            </Modal>

            <ClientDocumentModal
                documentToView={documentToView}
                onClose={() => setDocumentToView(null)}
                clientForDetail={clientForDetail}
                userProfile={userProfile}
                packages={packages}
                projects={projects}
                transactions={transactions}
                isSignatureModalOpen={isSignatureModalOpen}
                setIsSignatureModalOpen={setIsSignatureModalOpen}
                onSaveSignature={handleSaveSignature}
                onRemoveSignature={handleRemoveSignature}
                onEditDocument={handleEditDocument}
                onDownloadPDF={handleDownloadPDF}
                onShareDocumentWA={handleShareDocumentWA}
            />

            <ClientQrShareModals
                qrModalContent={qrModalContent}
                onCloseQrModal={() => setQrModalContent(null)}
                sharePreview={sharePreview}
                setSharePreview={setSharePreview}
                userProfile={userProfile}
                showNotification={showNotification}
            />

            {billingChatModal && (
                <BillingChatModal
                    isOpen={!!billingChatModal}
                    onClose={() => setBillingChatModal(null)}
                    client={billingChatModal}
                    projects={projects}
                    userProfile={userProfile}
                    showNotification={showNotification}
                />
            )}

            <ClientTransactionEditModal
                isOpen={isTransactionEditModalOpen}
                onClose={() => setIsTransactionEditModalOpen(false)}
                txFormData={txFormData}
                setTxFormData={setTxFormData}
                onSubmit={handleUpdateTransaction}
                cards={cards}
            />

            {showPdfPreviewModal && (
                <PdfPreviewModal
                    title="Preview Laporan Data Pengantin"
                    onGenerate={handleGeneratePdfBlob}
                    onClose={() => setShowPdfPreviewModal(false)}
                />
            )}
        </div>
    );
};

export default Clients;
