import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EyeIcon, PencilIcon } from '../../../../constants';
import { Client, ContractContent, ContractSection, Package, Profile, Project } from '../../../../types';
import { ContractPdfDownload, ContractPreview } from '../../../../features/packages/contracts';
import { buildDefaultContractContent, normalizeContractContent } from '../../../../features/packages/contracts/contractTemplate';
import { getContractByClient, saveContract } from '../../../../services/contracts';

interface ContractTabProps {
  client: Client;
  projects: Project[];
  packages: Package[];
  profile: Profile;
}

const inputClass =
  'w-full min-w-0 min-h-[44px] rounded-xl border border-brand-border bg-brand-surface px-3 py-2 text-xs text-brand-text-primary outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20';
const labelClass = 'block text-xs font-semibold text-brand-text-secondary mb-1';
const cardClass = 'rounded-2xl border border-brand-border bg-brand-surface/50 p-3 sm:p-4 space-y-3';
const sectionHeadingClass = 'text-xs font-bold text-brand-text-light border-t border-brand-border pt-3';

const definitionLabels = ['Pihak Pertama', 'Pihak Kedua', 'Event', 'Kesepakatan'];

const Field: React.FC<{
  id: string;
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
  rows?: number;
  placeholder?: string;
  full?: boolean;
}> = ({ id, label, value, onChange, type = 'text', rows, placeholder, full }) => (
  <div className={full ? 'sm:col-span-2' : ''}>
    <label className={labelClass} htmlFor={id}>{label}</label>
    {rows ? (
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={event => onChange(event.target.value)}
        className={`${inputClass} h-auto resize-y leading-relaxed`}
      />
    ) : (
      <input
        id={id}
        type={type}
        min={type === 'number' ? 0 : undefined}
        value={value}
        placeholder={placeholder}
        onChange={event => onChange(event.target.value)}
        className={inputClass}
      />
    )}
  </div>
);

const ContractSectionEditor: React.FC<{
  section: ContractSection;
  index: number;
  onChange: (updater: (section: ContractSection) => ContractSection) => void;
}> = ({ section, index, onChange }) => {
  const prefix = `contract-section-${section.id}`;

  return (
    <div className={cardClass}>
      <p className="text-[11px] font-bold uppercase tracking-wide text-brand-accent">
        Bagian {index + 1} dari {section.title}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field
          id={`${prefix}-title`}
          label="Judul Bagian"
          value={section.title}
          onChange={value => onChange(prev => ({ ...prev, title: value }))}
          full
        />
        <Field
          id={`${prefix}-intro`}
          label="Kalimat Pembukaan Bagian (kosongkan bila tidak ada)"
          value={section.intro || ''}
          rows={2}
          onChange={value => onChange(prev => ({ ...prev, intro: value }))}
          full
        />
      </div>

      {section.table && (
        <div className="space-y-3 border-t border-brand-border pt-3">
          <p className={sectionHeadingClass}>Tabel Bagian Ini</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field
              id={`${prefix}-header-left`}
              label="Judul Kolom 1"
              value={section.table.headers[0]}
              onChange={value => onChange(prev => ({
                ...prev,
                table: prev.table ? { ...prev.table, headers: [value, prev.table.headers[1]] } : undefined,
              }))}
            />
            <Field
              id={`${prefix}-header-right`}
              label="Judul Kolom 2"
              value={section.table.headers[1]}
              onChange={value => onChange(prev => ({
                ...prev,
                table: prev.table ? { ...prev.table, headers: [prev.table.headers[0], value] } : undefined,
              }))}
            />
          </div>
          <div className="space-y-2.5">
            {section.table.rows.map((row, rowIndex) => (
              <div key={row.id} className="rounded-xl border border-brand-border bg-brand-surface p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-brand-text-secondary">Baris {rowIndex + 1}</span>
                  <button
                    type="button"
                    aria-label={`Hapus baris ${rowIndex + 1} pada ${section.title}`}
                    onClick={() => onChange(prev => ({
                      ...prev,
                      table: prev.table ? { ...prev.table, rows: prev.table.rows.filter(item => item.id !== row.id) } : undefined,
                    }))}
                    className="min-h-[44px] px-3 rounded-lg border border-brand-border text-xs text-red-500"
                  >
                    Hapus
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass} htmlFor={`${prefix}-row-left-${row.id}`}>
                      {section.table?.headers[0] || 'Kolom 1'}
                    </label>
                    <input
                      id={`${prefix}-row-left-${row.id}`}
                      value={row.left}
                      onChange={event => onChange(prev => ({
                        ...prev,
                        table: prev.table ? {
                          ...prev.table,
                          rows: prev.table.rows.map(item => item.id === row.id ? { ...item, left: event.target.value } : item),
                        } : undefined,
                      }))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor={`${prefix}-row-right-${row.id}`}>
                      {section.table?.headers[1] || 'Kolom 2'}
                    </label>
                    <input
                      id={`${prefix}-row-right-${row.id}`}
                      value={row.right}
                      onChange={event => onChange(prev => ({
                        ...prev,
                        table: prev.table ? {
                          ...prev.table,
                          rows: prev.table.rows.map(item => item.id === row.id ? { ...item, right: event.target.value } : item),
                        } : undefined,
                      }))}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onChange(prev => ({
              ...prev,
              table: prev.table ? {
                ...prev.table,
                rows: [...prev.table.rows, { id: `${prefix}-row-${Date.now()}`, left: '', right: '' }],
              } : undefined,
            }))}
            className="min-h-[44px] px-3 rounded-lg border border-brand-border bg-brand-surface text-xs font-semibold text-brand-accent"
          >
            + Tambah Baris
          </button>
          <Field
            id={`${prefix}-note`}
            label="Catatan di Bawah Tabel"
            value={section.table.note || ''}
            onChange={value => onChange(prev => ({
              ...prev,
              table: prev.table ? { ...prev.table, note: value } : undefined,
            }))}
          />
        </div>
      )}

      {(section.clauses || []).length > 0 && (
        <div className="space-y-3 border-t border-brand-border pt-3">
          <p className={sectionHeadingClass}>Pasal &amp; Isi Ketentuan</p>
          {(section.clauses || []).map((item, clauseIndex) => (
            <div key={item.id} className="rounded-xl border border-brand-border bg-brand-surface p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-brand-text-secondary">Ketentuan {clauseIndex + 1}</span>
                <button
                  type="button"
                  aria-label={`Hapus ketentuan ${clauseIndex + 1} pada ${section.title}`}
                  onClick={() => onChange(prev => ({
                    ...prev,
                    clauses: (prev.clauses || []).filter(c => c.id !== item.id),
                  }))}
                  className="min-h-[44px] px-3 rounded-lg border border-brand-border text-xs text-red-500"
                >
                  Hapus
                </button>
              </div>
              <div>
                <label className={labelClass} htmlFor={`${prefix}-clause-label-${item.id}`}>Label (mis. PASAL 1)</label>
                <input
                  id={`${prefix}-clause-label-${item.id}`}
                  value={item.label}
                  placeholder="PASAL 1"
                  onChange={event => onChange(prev => ({
                    ...prev,
                    clauses: (prev.clauses || []).map(c => c.id === item.id ? { ...c, label: event.target.value } : c),
                  }))}
                  className={inputClass}
                />
              </div>
              <Field
                id={`${prefix}-clause-body-${item.id}`}
                label={`Isi Ketentuan ${clauseIndex + 1}`}
                value={item.body}
                rows={item.body.length > 220 ? 6 : 3}
                onChange={value => onChange(prev => ({
                  ...prev,
                  clauses: (prev.clauses || []).map(c => c.id === item.id ? { ...c, body: value } : c),
                }))}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange(prev => ({
              ...prev,
              clauses: [
                ...(prev.clauses || []),
                { id: `${prefix}-clause-${Date.now()}`, label: `PASAL ${(prev.clauses || []).length + 1}`, body: '' },
              ],
            }))}
            className="min-h-[44px] px-3 rounded-lg border border-brand-border bg-brand-surface text-xs font-semibold text-brand-accent"
          >
            + Tambah Pasal
          </button>
        </div>
      )}
    </div>
  );
};

const ContractTab: React.FC<ContractTabProps> = ({ client, projects, packages, profile }) => {
  const [content, setContent] = useState<ContractContent>(() =>
    buildDefaultContractContent({ client, projects, profile }),
  );
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const lastSavedRef = useRef('');
  const activeClientRef = useRef(client.id);
  const contentRef = useRef(content);
  const recordIdRef = useRef<string | null>(null);
  const projectIdRef = useRef(projects[0]?.id ?? null);
  const loadingRef = useRef(true);
  const savingRef = useRef(false);
  contentRef.current = content;
  projectIdRef.current = projects[0]?.id ?? null;

  useEffect(() => {
    let cancelled = false;
    activeClientRef.current = client.id;
    const fallback = buildDefaultContractContent({ client, projects, profile });
    setContent(fallback);
    contentRef.current = fallback;
    recordIdRef.current = null;
    lastSavedRef.current = '';
    setLoading(true);
    loadingRef.current = true;
    setIsEditing(false);
    setFeedback(null);
    setSaveState('saved');
    getContractByClient(client.id)
      .then(saved => {
        if (cancelled || !saved?.content) return;
        const normalized = normalizeContractContent(saved.content, fallback);
        setContent(normalized);
        contentRef.current = normalized;
        recordIdRef.current = saved.id;
        lastSavedRef.current = JSON.stringify(normalized);
      })
      .catch(error => {
        console.error('Gagal memuat kontrak:', error);
        if (!cancelled) setFeedback({ type: 'err', text: 'Gagal memuat kontrak dari database. Menampilkan template.' });
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          loadingRef.current = false;
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client.id]);

  const updateField = <K extends keyof ContractContent>(field: K, value: ContractContent[K]) => {
    setContent(prev => ({ ...prev, [field]: value }));
  };
  const updateParty = (field: keyof ContractContent['parties'], value: string) => {
    setContent(prev => ({ ...prev, parties: { ...prev.parties, [field]: value } }));
  };
  const updatePackage = (field: keyof ContractContent['packageDetails'], value: string | number) => {
    setContent(prev => ({ ...prev, packageDetails: { ...prev.packageDetails, [field]: value } }));
  };
  const updatePayment = (field: keyof ContractContent['payment'], value: string) => {
    setContent(prev => ({ ...prev, payment: { ...prev.payment, [field]: value } }));
  };
  const updateSection = (index: number, updater: (section: ContractSection) => ContractSection) => {
    setContent(prev => ({
      ...prev,
      sections: prev.sections.map((section, current) => (current === index ? updater(section) : section)),
    }));
  };
  const updateDefinition = (index: number, value: string) => {
    setContent(prev => ({
      ...prev,
      definitions: prev.definitions.map((item, current) => (current === index ? value : item)),
    }));
  };

  const persistNow = useCallback(async () => {
    if (loadingRef.current || savingRef.current) return;
    const current = contentRef.current;
    const serialized = JSON.stringify(current);
    if (serialized === lastSavedRef.current) return;

    const clientId = activeClientRef.current;
    savingRef.current = true;
    setSaveState('saving');
    try {
      const saved = await saveContract({
        id: recordIdRef.current,
        clientId,
        projectId: projectIdRef.current,
        content: current,
      });
      if (activeClientRef.current !== clientId) return;
      lastSavedRef.current = serialized;
      recordIdRef.current = saved.id;
      setSaveState('saved');
      setFeedback(null);
    } catch (error) {
      console.error('Gagal menyimpan kontrak:', error);
      if (activeClientRef.current !== clientId) return;
      setSaveState('error');
      setFeedback({ type: 'err', text: 'Gagal menyimpan otomatis. Ubah field apa pun untuk mencoba lagi.' });
    } finally {
      savingRef.current = false;
      if (activeClientRef.current === clientId && JSON.stringify(contentRef.current) !== lastSavedRef.current) {
        void persistNow();
      }
    }
  }, []);

  useEffect(() => {
    if (loading || JSON.stringify(content) === lastSavedRef.current) return;
    const timer = window.setTimeout(() => {
      void persistNow();
    }, 600);
    return () => window.clearTimeout(timer);
  }, [content, loading, persistNow]);

  const handleReset = () => {
    setContent(buildDefaultContractContent({ client, projects, profile }));
    setFeedback({ type: 'ok', text: 'Template kontrak dikembalikan ke standar MASSA.PHOTO dan tersimpan otomatis.' });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between rounded-2xl border border-brand-border bg-brand-bg/60 p-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-text-secondary">Dokumen kontrak</p>
          <h3 className="mt-1 text-base font-bold text-brand-text-light">Surat Perjanjian Kontrak Kerja</h3>
          <p className="mt-1 text-xs text-brand-text-secondary">
            {loading
              ? 'Memuat kontrak dari database...'
              : saveState === 'saving'
                ? 'Menyimpan perubahan otomatis...'
                : saveState === 'error'
                  ? 'Gagal menyimpan otomatis. Ubah field apa pun untuk mencoba lagi.'
                  : 'Setiap perubahan langsung tersimpan ke database.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center min-h-[36px] px-3 rounded-full text-[11px] font-semibold border ${
              saveState === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-brand-border bg-brand-surface text-brand-text-primary'
            }`}
            aria-live="polite"
          >
            {loading ? 'Memuat...' : saveState === 'saving' ? 'Menyimpan...' : saveState === 'error' ? 'Perlu diperiksa' : 'Tersimpan otomatis'}
          </span>
          {isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-surface text-sm font-semibold text-brand-text-secondary hover:text-brand-text-primary transition-colors"
            >
              <EyeIcon className="w-4 h-4" />
              Selesai Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl bg-brand-accent text-white text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              <PencilIcon className="w-4 h-4" />
              Edit Kontrak
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <p className={`text-xs font-medium ${feedback.type === 'ok' ? 'text-brand-text-secondary' : 'text-red-600'}`} aria-live="polite">
          {feedback.text}
        </p>
      )}

      {!isEditing && (
        <div className="space-y-3 min-w-0">
          <ContractPreview content={content} />
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <ContractPdfDownload
                content={content}
                fileName={`kontrak-kerja-${content.parties.clientName.trim().replace(/\s+/g, '-').toLowerCase()}.pdf`}
              />
            </div>
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="w-full sm:w-auto min-h-[44px] px-5 inline-flex items-center justify-center gap-2 rounded-xl border border-brand-border bg-brand-surface text-sm font-semibold text-brand-text-primary hover:bg-brand-bg transition-colors"
            >
              <PencilIcon className="w-4 h-4" />
              Edit Kontrak
            </button>
          </div>
        </div>
      )}

      {isEditing && (
      <div className="space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-border bg-brand-bg/60 px-4 py-3">
          <div>
            <p className="text-xs font-bold text-brand-text-light">Mode Edit Kontrak</p>
            <p className="text-[11px] text-brand-text-secondary">Ubah isi di bawah; setiap perubahan tersimpan otomatis.</p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-4 rounded-xl border border-brand-border bg-brand-surface text-sm font-semibold text-brand-text-secondary hover:text-brand-text-primary transition-colors"
          >
            Reset Template
          </button>
        </div>
        <div className={cardClass}>
          <p className="text-xs font-bold text-brand-text-light">1. Pihak &amp; Paket</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field id="contract-number" label="Nomor Kontrak" value={content.contractNumber} onChange={v => updateField('contractNumber', v)} />
            <Field id="contract-effective-date" label="Tanggal Efektif" value={content.effectiveDate} onChange={v => updateField('effectiveDate', v)} />
          </div>
          <p className={sectionHeadingClass}>Pihak Pertama (Vendor)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field id="contract-vendor-name" label="Nama Vendor" value={content.parties.vendorName} onChange={v => updateParty('vendorName', v)} />
            <Field id="contract-vendor-address" label="Alamat Vendor" value={content.parties.vendorAddress} onChange={v => updateParty('vendorAddress', v)} />
          </div>
          <p className={sectionHeadingClass}>Pihak Kedua (Client)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field id="contract-client-name" label="Nama Client" value={content.parties.clientName} onChange={v => updateParty('clientName', v)} />
            <Field id="contract-client-address" label="Alamat Client" value={content.parties.clientAddress} onChange={v => updateParty('clientAddress', v)} />
          </div>
          <p className={sectionHeadingClass}>Detail Paket &amp; Event</p>
          {packages.length > 0 && (
            <div>
              <label className={labelClass} htmlFor="contract-package-select">Isi otomatis dari daftar paket</label>
              <select
                id="contract-package-select"
                value=""
                onChange={event => {
                  const matched = packages.find(item => item.id === event.target.value);
                  if (matched) {
                    updatePackage('packageName', matched.name);
                    updatePackage('packagePrice', matched.price);
                  }
                }}
                className={inputClass}
              >
                <option value="">Pilih paket untuk mengisi nama &amp; harga...</option>
                {packages.map(item => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field id="contract-package-name" label="Nama Paket" value={content.packageDetails.packageName} onChange={v => updatePackage('packageName', v)} full />
            <Field id="contract-package-price" label="Harga Paket (Rp)" type="number" value={content.packageDetails.packagePrice} onChange={v => updatePackage('packagePrice', Number(v) || 0)} />
            <Field id="contract-duration" label="Durasi" value={content.packageDetails.duration} onChange={v => updatePackage('duration', v)} />
            <Field id="contract-event-date" label="Tanggal Event" value={content.packageDetails.eventDate} onChange={v => updatePackage('eventDate', v)} />
            <Field id="contract-location" label="Lokasi Event" value={content.packageDetails.location} onChange={v => updatePackage('location', v)} />
          </div>
        </div>

        <div className={cardClass}>
          <p className="text-xs font-bold text-brand-text-light">2. Pembukaan &amp; Definisi</p>
          <Field
            id="contract-agreement-line"
            label="Kalimat Pembuka"
            value={content.agreementLine}
            onChange={v => updateField('agreementLine', v)}
            full
          />
          <p className={sectionHeadingClass}>Definisi Para Pihak (sesuai urutan di kontrak)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {content.definitions.map((item, index) => (
              <Field
                key={index}
                id={`contract-definition-${index}`}
                label={definitionLabels[index] || `Definisi ${index + 1}`}
                value={item}
                rows={2}
                onChange={v => updateDefinition(index, v)}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => updateField('definitions', [...content.definitions, ''])}
            className="min-h-[44px] px-3 rounded-lg border border-brand-border bg-brand-surface text-xs font-semibold text-brand-accent"
          >
            + Tambah Definisi
          </button>
        </div>

        {content.sections.map((section, index) => (
          <ContractSectionEditor
            key={section.id}
            section={section}
            index={index}
            onChange={updater => updateSection(index, updater)}
          />
        ))}

        <div className={cardClass}>
          <p className="text-xs font-bold text-brand-text-light">Pembayaran</p>
          <Field id="payment-intro" label="Kalimat Pembukaan Pembayaran" value={content.payment.intro} onChange={v => updatePayment('intro', v)} rows={2} full />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-brand-border pt-3">
            <Field id="payment-dp" label="Down Payment" value={content.payment.dp} onChange={v => updatePayment('dp', v)} />
            <Field id="payment-full" label="Pelunasan" value={content.payment.fullPayment} onChange={v => updatePayment('fullPayment', v)} />
          </div>
          <p className={sectionHeadingClass}>Rekening Tujuan Pembayaran</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field id="payment-bank" label="Nama Bank" value={content.payment.bankName} onChange={v => updatePayment('bankName', v)} />
            <Field id="payment-account" label="Nomor Rekening" value={content.payment.accountNumber} onChange={v => updatePayment('accountNumber', v)} />
            <Field id="payment-holder" label="Atas Nama" value={content.payment.accountHolder} onChange={v => updatePayment('accountHolder', v)} full />
          </div>
        </div>

        <div className={cardClass}>
          <p className="text-xs font-bold text-brand-text-light">Penutup &amp; Tanda Tangan</p>
          <Field id="contract-closing" label="Penutup Kontrak" value={content.closing} onChange={v => updateField('closing', v)} rows={3} full />
          <p className={sectionHeadingClass}>Tanda Tangan Pihak Pertama</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field id="contract-signer" label="Nama Penandatangan" value={content.signerName} onChange={v => updateField('signerName', v)} />
            <Field id="contract-signer-role" label="Jabatan / Peran" value={content.signerRole} onChange={v => updateField('signerRole', v)} />
          </div>
        </div>

        <div className="space-y-3 border-t border-brand-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-brand-text-light">Pratinjau Dokumen A4</p>
              <p className="text-[10px] text-brand-text-secondary">Sama dengan hasil PDF</p>
            </div>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-surface text-sm font-semibold text-brand-text-primary hover:bg-brand-bg transition-colors"
            >
              <EyeIcon className="w-4 h-4" />
              Selesai Edit
            </button>
          </div>
          <ContractPreview content={content} />
          <ContractPdfDownload
            content={content}
            fileName={`kontrak-kerja-${content.parties.clientName.trim().replace(/\s+/g, '-').toLowerCase()}.pdf`}
          />
        </div>
      </div>
      )}
    </div>
  );
};

export default ContractTab;
