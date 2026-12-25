import React, { useState } from 'react';
import { ContractContent } from '../../../types';
import { generateContractPdf } from './ContractPdfGenerator';

export interface ContractPdfDownloadProps {
  content: ContractContent;
  fileName?: string;
  label?: string;
}

export const ContractPdfDownload: React.FC<ContractPdfDownloadProps> = ({
  content,
  fileName,
  label = 'Download Kontrak Kerja (A4)',
}) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const blob = await generateContractPdf(content);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || `kontrak-kerja-${content.parties.clientName.trim().replace(/\s+/g, '-').toLowerCase()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Gagal menghasilkan PDF. Silakan coba lagi.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={isGenerating}
      className="w-full min-h-[44px] rounded-xl bg-[#212121] text-white text-sm font-bold hover:bg-black disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
    >
      {isGenerating ? 'Menghasilkan PDF...' : label}
    </button>
  );
};

export default ContractPdfDownload;
