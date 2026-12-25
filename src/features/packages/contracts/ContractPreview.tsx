import React from 'react';
import { ContractContent } from '../../../types';

const formatRupiah = (amount: number) => `Rp ${Math.round(amount || 0).toLocaleString('id-ID')}`;

const ContractPreview: React.FC<{ content: ContractContent }> = ({ content }) => (
  <div className="bg-white text-[#1c1c1c] rounded-xl border border-brand-border shadow-sm overflow-hidden text-[11px] sm:text-xs leading-relaxed">
    <div className="bg-[#212121] text-white px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1">
      <div>
        <h4 className="text-base sm:text-lg font-bold tracking-tight">{content.title || 'KONTRAK KERJA'}</h4>
        <p className="text-[10px] sm:text-[11px] text-white/80">{content.subtitle}</p>
      </div>
      <div className="text-[10px] sm:text-[11px] sm:text-right text-white/90">
        <p className="font-semibold">{content.contractNumber}</p>
        <p>Tgl. Efektif: {content.effectiveDate || '-'}</p>
      </div>
    </div>

    <div className="px-4 sm:px-6 py-4 space-y-4">
      <table className="w-full border-collapse border border-neutral-300">
        <tbody>
          <tr>
            <th className="w-[38%] sm:w-[28%] text-left font-bold bg-neutral-100 border border-neutral-300 px-2.5 py-1.5 align-top">Pihak Pertama (Vendor)</th>
            <td className="border border-neutral-300 px-2.5 py-1.5">
              <p className="font-semibold">{content.parties.vendorName}</p>
              <p className="text-neutral-700">{content.parties.vendorAddress}</p>
            </td>
          </tr>
          <tr>
            <th className="text-left font-bold bg-neutral-100 border border-neutral-300 px-2.5 py-1.5 align-top">Pihak Kedua (Client)</th>
            <td className="border border-neutral-300 px-2.5 py-1.5">
              <p className="font-semibold">{content.parties.clientName}</p>
              <p className="text-neutral-700">{content.parties.clientAddress}</p>
            </td>
          </tr>
        </tbody>
      </table>

      <section>
        <h5 className="font-bold uppercase tracking-wide border-b border-neutral-300 pb-1 mb-2">Detail Paket &amp; Event</h5>
        <table className="w-full border-collapse border border-neutral-300">
          <tbody>
            {([
              ['Nama Paket', content.packageDetails.packageName],
              ['Harga Paket', formatRupiah(content.packageDetails.packagePrice)],
              ['Durasi', content.packageDetails.duration],
              ['Tanggal Event', content.packageDetails.eventDate],
              ['Lokasi', content.packageDetails.location],
            ] as [string, string][]).map(([label, value]) => (
              <tr key={label}>
                <th className="w-[38%] sm:w-[28%] text-left font-bold bg-neutral-100 border border-neutral-300 px-2.5 py-1.5">{label}</th>
                <td className="border border-neutral-300 px-2.5 py-1.5">{value || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <p className="font-bold mb-1">{content.agreementLine}</p>
        <ul className="list-disc pl-4 space-y-0.5 text-neutral-800">
          {content.definitions.filter(Boolean).map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </section>

      {content.sections.map(section => (
        <section key={section.id}>
          <h5 className="font-bold uppercase tracking-wide border-b border-neutral-300 pb-1 mb-2">
            {section.title}
          </h5>
          {section.intro?.trim() && <p className="mb-2 whitespace-pre-line">{section.intro}</p>}
          {section.table && (
            <div className="mb-2">
              <table className="w-full border-collapse border border-neutral-300">
                <thead>
                  <tr className="bg-[#212121] text-white">
                    <th className="text-left font-bold border border-neutral-300 px-2.5 py-1.5 w-[38%] sm:w-[36%]">
                      {section.table.headers[0]}
                    </th>
                    <th className="text-left font-bold border border-neutral-300 px-2.5 py-1.5">
                      {section.table.headers[1]}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {section.table.rows.map(row => (
                    <tr key={row.id}>
                      <td className="border border-neutral-300 px-2.5 py-1.5 align-top">{row.left}</td>
                      <td className="border border-neutral-300 px-2.5 py-1.5 align-top">{row.right}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {section.table.note?.trim() && (
                <p className="italic text-neutral-600 mt-1">{section.table.note}</p>
              )}
            </div>
          )}
          {(section.clauses || []).map(item => (
            <div key={item.id} className="mb-1.5">
              {item.label.trim() && <p className="font-bold">{item.label}</p>}
              {item.body.trim() && <p className="whitespace-pre-line">{item.body}</p>}
            </div>
          ))}
        </section>
      ))}

      <section>
        <h5 className="font-bold uppercase tracking-wide border-b border-neutral-300 pb-1 mb-2">Payment (Pembayaran)</h5>
        <p className="mb-2">{content.payment.intro}</p>
        <table className="w-full border-collapse border border-neutral-300">
          <tbody>
            <tr>
              <th className="w-[38%] sm:w-[28%] text-left font-bold bg-neutral-100 border border-neutral-300 px-2.5 py-1.5 align-top">Skema Pembayaran</th>
              <td className="border border-neutral-300 px-2.5 py-1.5 whitespace-pre-line">
                {content.payment.dp}
                {'\n'}
                {content.payment.fullPayment}
              </td>
            </tr>
            <tr>
              <th className="text-left font-bold bg-neutral-100 border border-neutral-300 px-2.5 py-1.5 align-top">Rekening Pembayaran</th>
              <td className="border border-neutral-300 px-2.5 py-1.5">
                <p className="font-semibold">{content.payment.bankName} {content.payment.accountNumber}</p>
                <p>Atas Nama: {content.payment.accountHolder}</p>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <p className="whitespace-pre-line">{content.closing}</p>

      <div className="grid grid-cols-2 gap-4 pt-6 text-[10px] sm:text-xs">
        <div>
          <p>Pihak Pertama,</p>
          <div className="h-12" />
          <p className="font-bold">{content.signerName || content.parties.vendorName}</p>
          <p className="text-neutral-600">{content.signerRole}</p>
        </div>
        <div>
          <p>Pihak Kedua,</p>
          <div className="h-12" />
          <p className="font-bold">{content.parties.clientName}</p>
          <p className="text-neutral-600">CLIENT</p>
        </div>
      </div>
    </div>

    <div className="border-t border-neutral-200 px-4 sm:px-6 py-2 flex flex-wrap justify-between gap-2 text-[9px] italic text-neutral-500">
      <span>Dokumen kontrak kerja digital oleh {content.parties.vendorName}</span>
      <span>Format A4 • Pratinjau langsung</span>
    </div>
  </div>
);

export default ContractPreview;
