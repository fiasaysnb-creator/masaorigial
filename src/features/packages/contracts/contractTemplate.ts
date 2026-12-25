import { Client, ContractContent, ContractSection, Profile, Project } from '../../../types';

const row = (id: string, left: string, right: string) => ({ id, left, right });
const clause = (id: string, label: string, body: string) => ({ id, label, body });

function parseBankAccount(bankAccount?: string, fallbackHolder = ''): {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
} {
  const match = (bankAccount || '').match(/^([A-Za-z0-9. ]+?)\s+([0-9\- ]{6,})\s+a\.n\.?\s*(.+)$/i);
  if (match) {
    return {
      bankName: match[1].trim(),
      accountNumber: match[2].trim(),
      accountHolder: match[3].trim(),
    };
  }
  return {
    bankName: bankAccount?.trim().split(/\s+/)[0] || 'BCA',
    accountNumber: '',
    accountHolder: fallbackHolder,
  };
}

function formatEventDate(date?: string): string {
  if (!date) return '-';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function buildDefaultContractContent(params: {
  client: Client;
  projects: Project[];
  profile: Profile;
}): ContractContent {
  const { client, projects, profile } = params;
  const latestProject = projects[0];
  const vendorName = profile.companyName || 'Massa.Photo';
  const vendorAddress = profile.address || 'JL. KH. Jamhari No. 13 Kaujon Buah Gede, Serang, Banten';
  const signerName = profile.authorizedSigner || vendorName;
  const bank = parseBankAccount(profile.bankAccount, signerName);
  const effectiveDate = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const sections: ContractSection[] = [
    {
      id: 'processing-wedding',
      title: 'PROSES PENGERJAAN FILE PHOTO DAN VIDEO',
      intro: `Berikut kami sebagai ${vendorName} melampirkan proses dan waktu dalam pengerjaan file photo dan video :`,
      table: {
        headers: ['WEDDING', 'Waktu Pengerjaan'],
        rows: [
          row('w1', 'Preview (sampel) photo', '7 hari kerja setelah pemotretan berlangsung'),
          row('w2', 'Video Teaser', '14 hari kerja setelah pemotretan berlangsung'),
          row('w3', 'Video Highlight', '30 hari kerja setelah pemotretan berlangsung'),
          row('w4', 'Final edit photo', '14 hari kerja setelah pemotretan berlangsung'),
          row('w5', 'Layout draft album', '14 hari kerja setelah final edit foto dikirimkan'),
          row('w6', 'Produksi album + Box', '30 hari kerja setelah draft album disetujui'),
        ],
        note: '* Sabtu, Minggu tidak dihitung',
      },
    },
    {
      id: 'processing-prewedding',
      title: 'PREWEDDING, ENGAGEMENT, PENGAJIAN SIRAMAN',
      table: {
        headers: ['Jenis Output', 'Waktu Pengerjaan'],
        rows: [
          row('p1', 'Preview (sampel) photo', '7 hari kerja setelah pemotretan berlangsung'),
          row('p2', 'Final edit photo', '14 hari kerja setelah pemotretan berlangsung'),
          row('p3', 'Final Video Teaser', '14 hari kerja setelah pemotretan berlangsung'),
          row('p4', 'Layout draft album', '30-60 hari kerja setelah Pihak Kedua menyetujui desain album dari Pihak Pertama'),
          row('p5', 'Produksi cetak pembesaran foto', '20 hari kerja setelah Pihak Kedua memilih foto yang akan dicetak'),
        ],
        note: '* Sabtu, Minggu tidak dihitung',
      },
    },
    {
      id: 'music',
      title: 'PEMILIHAN MUSIK UNTUK VIDEO',
      clauses: [
        clause(
          'm1',
          '',
          'Pemilihan musik sebaiknya dilakukan sebelum hari H event oleh Pihak Kedua, namun apabila sampai dengan H+7 belum ada pemilihan musik, berarti Pihak Kedua telah menyerahkan pemilihan musik sepenuhnya kepada Pihak Pertama.',
        ),
      ],
    },
    {
      id: 'extra-hours',
      title: 'KELEBIHAN JAM KERJA (EXTRA HOURS)',
      intro: 'Berikut adalah rincian biaya mengenai KELEBIHAN JAM KERJA / EXTRA HOURS jika terjadi pada saat proses pemotretan :',
      table: {
        headers: ['Jenis Sesi', 'Biaya Extra Hours'],
        rows: [
          row('e1', 'Akad / resepsi saja', 'Rp 300.000 / jam'),
          row('e2', 'Engagement', 'Rp 300.000 / jam'),
          row('e3', 'Prewedding', 'Rp 500.000 / jam'),
          row('e4', 'Studio session', 'Rp 300.000 / jam'),
          row('e5', 'Pengajian siraman', 'Rp 300.000 / jam'),
          row('e6', 'Wedding (akad & resepsi)', 'Rp 400.000 / jam'),
        ],
        note: 'Detail jam kerja yang disediakan oleh Pihak Pertama tertera pada pricelist & invoice.',
      },
    },
    {
      id: 'location-permit',
      title: 'PERIZINAN LOKASI PREWEDDING',
      clauses: [
        clause(
          'lp1',
          'PASAL 1',
          'Seluruh paket sesi foto tidak termasuk dengan perias/kostum/perizinan lokasi/proper tambahan diluar proper yang sudah dimiliki Pihak Pertama.',
        ),
        clause(
          'lp2',
          'PASAL 2',
          'Terkait perias/kostum/perizinan lokasi/persewaan proper pendukung, Pihak Pertama hanya merekomendasikan kepada Pihak Kedua. Jika diperlukan pemesanan sebelumnya, sepenuhnya dilakukan oleh Pihak Kedua.',
        ),
      ],
    },
    {
      id: 'lateness',
      title: 'KETERLAMBATAN',
      clauses: [
        clause(
          'l1',
          '',
          'Jam kerja akan dihitung dari waktu yang sudah disepakati bersama. Pihak Pertama akan memberikan ekstra tambahan jam kerja apabila Pihak Pertama datang terlambat saat sesi foto berlangsung sesuai dengan jam keterlambatan yang sudah disepakati.',
        ),
        clause(
          'l2',
          '',
          'Pihak Pertama akan memberikan charge penambahan ekstra jam kerja kepada Pihak Kedua apabila Pihak Kedua datang terlambat dari jam yang sudah disepakati dengan toleransi waktu 30 menit. Additional charge diberikan sesuai dengan pricelist extra penambahan jam kerja sesuai dengan paket yang dipilih.',
        ),
      ],
    },
    {
      id: 'outfit',
      title: 'KETERIKATAN JUMLAH OUTFIT SAAT SESI PREWEDDING',
      clauses: [
        clause(
          'o1',
          '',
          'Jumlah konsep/outfit yang sudah tertera di Invoice bersifat mengikat dan tidak bisa ditambah, sekalipun masih dalam lingkup jam kerja.',
        ),
        clause(
          'o2',
          '',
          'Pihak Pertama akan memberikan charge penambahan ekstra outfit sebesar Rp300.000,-/outfit apabila selama sesi prewedding terdapat tambahan outfit.',
        ),
      ],
    },
    {
      id: 'revisions-photo-video',
      title: 'REVISI PHOTO DAN VIDEO',
      intro: 'Berikut adalah proses pengerjaan revisi yang kami (Pihak Pertama) lakukan :',
      clauses: [
        clause('rv1', 'PASAL 1', 'Pihak Pertama hanya akan memberikan 1x revisi photo dan video kepada Pihak Kedua.'),
        clause(
          'rv2',
          'PASAL 2',
          'Waktu yang diberikan untuk revisi adalah 7 Hari setelah Pihak Pertama mengirimkan file preview kepada Pihak Kedua, jika lewat dari waktu tersebut maka Pihak Pertama tidak akan memproses pengerjaan revisi yang diajukan oleh Pihak Kedua.',
        ),
        clause(
          'rv3',
          'PASAL 3',
          'Pihak Pertama hanya menerima revisi dari Pihak Kedua berupa CROP PHOTO, DELETING SCENE, dan TRANSITION EFFECT. Pihak Pertama hanya merevisi warna sesuai dengan tone yang ada di portofolio Pihak Pertama.',
        ),
        clause(
          'rv4',
          'PASAL 4',
          'Pihak Pertama TIDAK MENERIMA REVISI BERUPA PENGHILANGAN KERUTAN, PENGHILANGAN TATO, PENGURUSAN ATAU PENGECILAN ANGGOTA BADAN dan hal yang sejenisnya.',
        ),
        clause('rv5', 'PASAL 5', 'Pihak Pertama tidak menerima revisi perubahan lagu pada backsound video apapun.'),
      ],
    },
    {
      id: 'revisions-album',
      title: 'REVISI ALBUM',
      clauses: [
        clause(
          'ra1',
          'PASAL 1',
          'Pihak Pertama hanya memproses revisi album dengan daftar foto yang sudah terdapat di dalam folder edited photos. Revisi album menggunakan foto selain foto yang sudah diedit akan dikenakan biaya tambahan edit penambahan foto.',
        ),
      ],
    },
    {
      id: 'cancellation',
      title: 'CANCELATION PROCESS (PEMBATALAN) DAN PENGGANTIAN JADWAL',
      intro: 'Berikut adalah rincian mengenai CANCELATION PROCESS (PEMBATALAN) dan PENGGANTIAN JADWAL :',
      clauses: [
        clause(
          'c1',
          'PASAL 1',
          'Pembatalan yang dilakukan sepihak maka uang muka TIDAK DAPAT DIKEMBALIKAN (non-refundable).',
        ),
      ],
    },
    {
      id: 'data-management',
      title: 'DATA MANAGEMENT',
      intro: 'Berikut adalah rincian mengenai Pengelolaan Data:',
      clauses: [
        clause(
          'dm1',
          'PASAL 1',
          'Pihak Pertama bertanggung jawab untuk memastikan keamanan dan keselamatan data (baik foto ataupun video) yang diserahkan oleh Pihak Kedua untuk keperluan kerjasama.\nPihak Pertama hanya akan bertanggung jawab terhadap file cloud (Google Drive) Pihak Kedua selama 3 bulan. Setelah 3 bulan Pihak Kedua menerima link Google Drive, maka Pihak Pertama tidak bertanggung jawab lagi untuk cadangan file di Google Drive dikarenakan penyimpanan yang terbatas. Sebaiknya Pihak Kedua segera mengunduh dan menyalin data segera setelah Pihak Pertama memberikan link Google Drive. Pihak Pertama sarankan untuk segera mencadangkan data baik di hard drive maupun di penyimpanan awan Pihak Kedua untuk keamanan tambahan.\nPihak Pertama akan bertanggung jawab apabila terjadi kehilangan pada seluruh data (baik foto ataupun video) yang disebabkan oleh non-human error sebelum file edited selesai/dikirimkan. Apabila dalam waktu 30 hari setelah sesi, seluruh file rusak/hilang, maka Pihak Pertama akan melakukan refund sebesar 70% dari total invoice.',
        ),
        clause(
          'dm2',
          'PASAL 2',
          'Pihak Pertama bertanggung jawab untuk menyimpan data pada Pihak Kedua (hard drive) terhitung 3 bulan sejak acara berlangsung.',
        ),
      ],
    },
    {
      id: 'force-majeure',
      title: 'FORCE MAJEURE',
      intro: 'Berikut adalah rincian mengenai FORCE MAJEURE :',
      clauses: [
        clause(
          'fm1',
          'PASAL 1',
          'Jika terdapat FORCE MAJEURE saat proses pemotretan maka akan dilakukan PENGATURAN ULANG JADWAL sesuai kesepakatan bersama antara Pihak Pertama DAN Pihak Kedua TANPA MENGHANGUSKAN DOWN PAYMENT (Uang Muka) yang telah dibayarkan sebelumnya.',
        ),
        clause(
          'fm2',
          'PASAL 2',
          'Sehubungan dengan penjelasan yang terdapat dalam PASAL 1, proses pemotretan dilakukan sesuai dengan SISA JAM KERJA.',
        ),
        clause(
          'fm3',
          'PASAL 3',
          'Jika FORCE MAJEURE terjadi sebelum dilakukannya proses pemotretan, maka akan dilakukan PENGATURAN ULANG JADWAL sesuai kesepakatan bersama antara Pihak Pertama DAN Pihak Kedua TANPA MENGHANGUSKAN DOWN PAYMENT (Uang Muka) yang telah dibayarkan sebelumnya.',
        ),
      ],
    },
    {
      id: 'album-production',
      title: 'PENGERJAAN ALBUM',
      intro: 'Berikut adalah rincian mengenai Pengerjaan Album Wedding:',
      clauses: [
        clause(
          'ap1',
          'PASAL 1',
          'Pihak Pertama mengirimkan draft album Wedding kepada Pihak Kedua dalam kurun waktu 14 hari kerja dari final edit foto dikirimkan.',
        ),
        clause(
          'ap2',
          'PASAL 2',
          'Apabila dalam kurun 14 hari dari file draft album dikirim Pihak Pertama tidak mendapatkan respon balik/daftar revisi dari Pihak Kedua, maka Pihak Pertama akan langsung memproses cetak album wedding dan album yang sudah dalam proses cetak tidak dapat direvisi kembali.',
        ),
      ],
    },
    {
      id: 'output-storage',
      title: 'PENYIMPANAN OUTPUT',
      clauses: [
        clause(
          'os1',
          'PASAL 1',
          'Apabila dalam kurun waktu 2 bulan sejak output (frame ataupun album) Pihak Pertama belum menerima konfirmasi pengiriman/pengambilan barang dari Pihak Kedua, maka output diluar tanggung jawab Pihak Pertama.',
        ),
      ],
    },
    {
      id: 'output-delivery',
      title: 'PENGIRIMAN OUTPUT',
      intro: 'Berikut adalah rincian mengenai Pengiriman Output:',
      clauses: [
        clause(
          'od1',
          'PASAL 1',
          'Pihak Pertama tidak bertanggung jawab untuk kondisi output setelah output diletakkan di ekspedisi. Segala bentuk kerusakan oleh pengiriman merupakan resiko dari pihak ekspedisi. Untuk pengiriman, Pihak Kedua menanggung ongkos kirim pengiriman output yang akan diinfokan di hari pengiriman.',
        ),
      ],
    },
  ];

  return {
    contractNumber: `KK/${new Date().getFullYear()}/${client.id.slice(0, 6).toUpperCase()}`,
    effectiveDate,
    title: 'KONTRAK KERJA',
    subtitle: `yang dilampirkan oleh ${vendorName} kepada CLIENT`,
    definitions: [
      `Pihak Pertama adalah ${vendorName} sebagai penyedia layanan dokumentasi pernikahan`,
      'Pihak Kedua adalah CLIENT atau pemberi kerja kepada pihak pertama',
      'Event adalah sesi foto/video apapun yang akan melibatkan Pihak Pertama dan Pihak Kedua',
      'Para pihak sepakat untuk menggunakan peraturan yang ada dalam Perjanjian Kerjasama ini',
    ],
    agreementLine: 'Para pihak menerangkan terlebih dahulu hal-hal sebagai berikut:',
    parties: {
      clientName: client.name || 'CLIENT',
      clientAddress: client.address || client.homeAddress || 'Alamat tidak terdaftar',
      vendorName,
      vendorAddress,
    },
    packageDetails: {
      packageName: latestProject?.packageName || 'Paket Dokumentasi Pernikahan',
      packagePrice: latestProject?.totalCost || 0,
      duration: latestProject?.durationSelection || 'Sesuai pricelist & invoice',
      eventDate: formatEventDate(latestProject?.date),
      location: latestProject?.location || '-',
    },
    sections,
    payment: {
      intro: 'Berikut rincian dari proses PAYMENT (Pembayaran) yang harus dilakukan Pihak Kedua kepada Pihak Pertama :',
      dp: 'Down payment 30%',
      fullPayment: 'Full payment H-3',
      bankName: bank.bankName,
      accountNumber: bank.accountNumber,
      accountHolder: bank.accountHolder,
    },
    closing:
      'Demikian rincian Surat Perjanjian Kontrak Kerja yang Pihak Pertama ajukan kepada Pihak Kedua dimohon agar Pihak Kedua membaca baik-baik sesuai rincian yang Pihak Pertama sampaikan sebelum menyetujui untuk melakukan kerjasama ini. Terima kasih.',
    signerName,
    signerRole: `Penanggung Jawab ${vendorName}`,
  };
}

/**
 * Menyelaraskan kontrak tersimpan dengan urutan template terbaru tanpa
 * menghapus suntingan pengguna. Kontrak lama yang menggabungkan REVISI
 * PHOTO/VIDEO dan REVISI ALBUM dipecah kembali ke dua bagian terpisah.
 */
export function normalizeContractContent(
  saved: ContractContent,
  fallback: ContractContent,
): ContractContent {
  const legacy = saved.sections.find(section =>
    (section.clauses || []).some(item => /^REVISI ALBUM$/i.test(item.label.trim())),
  );
  const savedById = new Map(saved.sections.map(section => [section.id, section]));

  if (legacy) {
    const albumStart = (legacy.clauses || []).findIndex(item =>
      /^REVISI ALBUM$/i.test(item.label.trim()),
    );
    const photoClauses = albumStart >= 0 ? (legacy.clauses || []).slice(0, albumStart) : legacy.clauses || [];
    const albumClauses = albumStart >= 0 ? (legacy.clauses || []).slice(albumStart + 1) : [];
    const existingPhoto = savedById.get('revisions-photo-video');
    const photoTitle = existingPhoto && existingPhoto.title.trim() !== 'REVISI'
      ? existingPhoto.title
      : 'REVISI PHOTO DAN VIDEO';
    savedById.set('revisions-photo-video', {
      ...(existingPhoto || {
        id: 'revisions-photo-video',
        title: photoTitle,
        intro: legacy.intro,
        clauses: [],
      }),
      title: photoTitle,
      intro: legacy.intro ?? existingPhoto?.intro,
      clauses: photoClauses.length ? photoClauses : existingPhoto?.clauses || [],
    });
    if (albumClauses.length) {
      savedById.set('revisions-album', {
        ...(savedById.get('revisions-album') || { id: 'revisions-album', title: 'REVISI ALBUM', clauses: [] }),
        title: 'REVISI ALBUM',
        clauses: albumClauses,
      });
    }
  }

  return {
    ...fallback,
    ...saved,
    parties: { ...fallback.parties, ...saved.parties },
    packageDetails: { ...fallback.packageDetails, ...saved.packageDetails },
    payment: { ...fallback.payment, ...saved.payment },
    sections: fallback.sections.map(section => savedById.get(section.id) ?? section),
    definitions: saved.definitions?.length ? saved.definitions : fallback.definitions,
  };
}
