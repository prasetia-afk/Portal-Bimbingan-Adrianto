import type {
  AnalysisClusterDef,
  DefenseQuestion,
  RubricDimensionDef,
  StudentRecord,
  WeeklyLogRecord,
} from '../types/agribusiness';

export const RUBRIC_DIMENSIONS: RubricDimensionDef[] = [
  {
    id: 'urgensi',
    label: 'Urgensi Masalah & Research Gap',
    weight: 10,
    excellent: 'Fenomena didukung data empiris mutakhir (BPS/dinas/observasi awal); celah riset tajam; rumusan masalah spesifik & operasional.',
    good: 'Fenomena jelas dan didukung data relevan, namun pemetaan research gap terhadap studi terdahulu masih deskriptif.',
    major: 'Latar belakang terlalu umum/klise; data kedaluwarsa (>5 tahun tanpa alasan); rumusan masalah ambigu atau terlalu luas.',
    unready: 'Tidak ada masalah penelitian yang jelas; tidak didukung data empiris; sekadar menyalin latar belakang skripsi lain.',
  },
  {
    id: 'teori',
    label: 'Landasan Teori & Kerangka Pemikiran',
    weight: 15,
    excellent: 'Teori ekonomi/manajemen agribisnis tepat & relevan; pustaka primer mutakhir dominan; bagan kerangka pikir logis dan konsisten dengan hipotesis.',
    good: 'Teori utama relevan, namun sintesis penelitian terdahulu kurang kritis atau alur kerangka pikir memiliki sedikit lompatan logika.',
    major: 'Tinjauan pustaka hanya kumpulan definisi buku teks lama; tidak ada benang merah antara teori, variabel, dan hipotesis.',
    unready: 'Kerangka pemikiran tidak nyambung dengan topik; dominan sumber tidak kredibel (blog/skripsi tanpa jurnal bereputasi).',
  },
  {
    id: 'keselarasan',
    label: 'Keselarasan Desain & Alat Analisis',
    weight: 25,
    excellent: '100% sinkron antara tujuan, definisi operasional variabel, skala data, dan model analisis; spesifikasi model & asumsi matematis tepat.',
    good: 'Alat analisis utama sudah tepat untuk tujuan, namun terdapat kekurangan minor pada spesifikasi variabel kontrol atau indikator pengukuran.',
    major: 'Terjadi mismatch alat analisis (misal: OLS untuk variabel dependen biner, atau tidak memisahkan biaya implisit pada kelayakan usahatani).',
    unready: 'Alat analisis keliru secara fundamental sehingga tidak mampu menjawab rumusan masalah; definisi operasional variabel kacau.',
  },
  {
    id: 'sampling',
    label: 'Sampling & Instrumen Lapangan',
    weight: 15,
    excellent: 'Teknik sampling tepat secara metodologis dan sesuai populasi petani/pelaku pasar; ukuran sampel memadai; kuesioner teruji validitas & reliabilitas.',
    good: 'Teknik sampling dan jumlah sampel cukup memadai, namun justifikasi lokasi penelitian atau uji instrumen kurang rinci dijelaskan.',
    major: 'Ukuran sampel terlalu kecil untuk model yang dipakai (misal regresi/SEM); kriteria purposive tidak jelas; kuesioner bias/membingungkan.',
    unready: 'Penentuan responden asal-asalan tanpa dasar metodologis; instrumen tidak mengukur indikator yang diklaim pada Bab III.',
  },
  {
    id: 'integritas',
    label: 'Akurasi Olah Data & Integritas Lapangan',
    weight: 15,
    excellent: 'Perhitungan akurat dan konsisten lintas tabel; seluruh uji prasyarat/asumsi klasik atau evaluasi model SEM terpenuhi; data mentah lolos uji kewajaran agronomi.',
    good: 'Hasil olah data benar secara umum, namun penyajian tabel/uji diagnostik kurang lengkap atau ada ketidakkonsistenan pembulatan kecil.',
    major: 'Terdapat kesalahan interpretasi koefisien (misal: elastisitas, R-square, p-value, NPV/IRR); uji asumsi diabaikan; ada anomali data mencurigakan.',
    unready: 'Kesalahan hitung fatal; hasil bertentangan dengan output software; indikasi kuat manipulasi/fabrikasi data lapangan.',
  },
  {
    id: 'pembahasan',
    label: 'Kedalaman Pembahasan & Implikasi',
    weight: 15,
    excellent: 'Pembahasan menjelaskan mekanisme lapangan (mengapa terjadi), berdialog kritis dengan riset terdahulu, serta menghasilkan rekomendasi taktis & realistis.',
    good: 'Pembahasan mengaitkan hasil dengan kondisi lapang dan beberapa literatur, namun analisis mendalam atau implikasi kebijakan masih agak normatif.',
    major: 'Pembahasan hanya mengulang narasi angka tabel (X berpengaruh signifikan terhadap Y) tanpa konteks agronomi/kelembagaan; saran terlalu klise.',
    unready: 'Tidak ada pembahasan substantif; kesimpulan tidak menjawab tujuan penelitian atau memuat klaim yang tidak pernah diuji.',
  },
  {
    id: 'tatatulis',
    label: 'Tata Tulis, Tabel & Sitasi',
    weight: 5,
    excellent: 'Patuh penuh pada pedoman prodi; bahasa ilmiah baku & efektif; 100% sitasi sinkron dengan daftar pustaka (Zotero/Mendeley).',
    good: 'Format rapi dan bahasa cukup baik, hanya terdapat sedikit kesalahan tik (typo) atau ketidakkonsistenan format tabel minor.',
    major: 'Banyak kesalahan tata bahasa, format tabel/gambar tidak standar, serta ditemukan ketidaksinkronan antara kutipan teks dan daftar pustaka.',
    unready: 'Format berantakan; tidak mengikuti pedoman prodi; ditemukan indikasi plagiarisme atau daftar pustaka fiktif.',
  },
];

export const ANALYSIS_CLUSTERS: AnalysisClusterDef[] = [
  {
    id: 'usahatani',
    cluster: 'Analisis Usahatani, Biaya & Kelayakan Investasi',
    standardTools: 'R/C Ratio, B/C, BEP, NPV, IRR, Net B/C, Payback Period, Analisis Sensitivitas',
    redFlags: [
      'Mencampur biaya tunai (eksplisit) dan biaya diperhitungkan (TKDK, sewa lahan sendiri) tanpa pemisahan.',
      'Lupa menghitung penyusutan alat & umur ekonomis tanaman tahunan.',
      'Mengabaikan biaya prapanen (TBM) pada komoditas perkebunan.',
    ],
    verificationStandard: 'Pastikan arus kas sesuai umur teknis komoditas, discount rate berdasar suku bunga riil/KUR yang jelas, dan uji sensitivitas memakai skenario penurunan harga/produksi yang realistis.',
  },
  {
    id: 'produksi',
    cluster: 'Produksi & Efisiensi Teknis / Ekonomis',
    standardTools: 'Fungsi Produksi Cobb-Douglas / Translog, Stochastic Frontier Analysis (SFA), Data Envelopment Analysis (DEA)',
    redFlags: [
      'Menggunakan skala unit input tidak seragam (misal campur kg dan karung tanpa konversi).',
      'Melakukan estimasi OLS lalu mengklaim mengukur efisiensi teknis (seharusnya frontier SFA/DEA).',
      'Mengabaikan multikolinearitas berat antar-input.',
    ],
    verificationStandard: 'Verifikasi konversi satuan per hektar atau per skala usaha; pastikan interpretasi koefisien Cobb-Douglas sebagai elastisitas produksi; cek nilai gamma & LR-test pada SFA atau asumsi CRS vs VRS pada DEA.',
  },
  {
    id: 'adopsi',
    cluster: 'Adopsi Teknologi, Partisipasi & Keputusan Petani',
    standardTools: 'Regresi Logit / Probit (biner), Multinomial Logit, Ordered Probit, Tobit (data tersensor), PSM/ESR',
    redFlags: [
      'Menggunakan regresi linear berganda (OLS) pada variabel dependen 0/1 (mengadopsi vs tidak).',
      'Menginterpretasikan koefisien Logit secara langsung tanpa Odds Ratio atau Marginal Effects.',
      'Bias seleksi saat membandingkan pendapatan peserta vs non-peserta program.',
    ],
    verificationStandard: 'Wajib cek Marginal Effects (dy/dx) untuk interpretasi besaran pengaruh; pastikan uji Goodness-of-Fit (Hosmer-Lemeshow / Pseudo R2 / akurasi klasifikasi); sarankan kontrol bias seleksi (PSM/ESR) jika mengklaim dampak program.',
  },
  {
    id: 'pemasaran',
    cluster: 'Pemasaran, Rantai Pasok & Rantai Nilai',
    standardTools: 'Margin Pemasaran, Farmer\'s Share, Efisiensi Pemasaran, Integrasi Pasar (ECM/Kointegrasi), Value Chain Mapping',
    redFlags: [
      'Menghitung margin hanya dari selisih harga tanpa merinci biaya pemasaran (transportasi, susut bobot, pengemasan).',
      'Tidak membedakan mutu/grade produk saat membandingkan harga antar-lembaga pemasaran.',
      'Hanya mewawancarai petani tanpa menelusuri tengkulak/pedagang pengumpul.',
    ],
    verificationStandard: 'Pastikan penelusuran rantai dilakukan secara forward tracing dari petani hingga konsumen/pabrik; cek konsistensi harga di tingkat lembaga yang sama dan perhitungan susut pascapanen.',
  },
  {
    id: 'konsumen',
    cluster: 'Perilaku Konsumen, Digital Marketing & Manajemen Agribisnis',
    standardTools: 'SEM-PLS (SmartPLS), CB-SEM (AMOS/LISREL), IPA, CSI, Regresi Ordinal, Conjoint Analysis',
    redFlags: [
      'Memakai SEM-PLS dengan sampel terlalu kecil atau tanpa melapor HTMT (validitas diskriminan) dan R2/Q2.',
      'Memperlakukan skor Likert tunggal sebagai data rasio tanpa justifikasi.',
      'Indikator reflektif vs formatif tertukar pada konstruk perilaku konsumen atau pemasaran digital.',
    ],
    verificationStandard: 'Verifikasi Outer Model (Loading > 0.70, AVE > 0.50, CR > 0.70, HTMT < 0.85/0.90) dan Inner Model (VIF < 5, bootstrapping p-value, f2, Q2).',
  },
  {
    id: 'kebijakan',
    cluster: 'Analisis Kebijakan, Strategi & Kelembagaan',
    standardTools: 'Policy Analysis Matrix (PAM), AHP/ANP, SWOT-QSPM, Interpretive Structural Modeling (ISM), Analisis Kelembagaan Kualitatif',
    redFlags: [
      'Pada PAM: gagal membedakan harga privat (pasar) dan harga sosial (border price/parity price).',
      'Pada AHP: rasio konsistensi (CR) > 0,10 tetap dipaksakan.',
      'Pada SWOT: pemberian bobot & rating dilakukan sendiri oleh mahasiswa tanpa FGD/pakar.',
    ],
    verificationStandard: 'Cek sumber harga paritas (FOB/CIF) dan nilai tukar bayangan pada PAM; pastikan seluruh matriks AHP memiliki CR <= 0,10; verifikasi kredibilitas & jumlah informan kunci (triangulasi).',
  },
  {
    id: 'agroindustri',
    cluster: 'Agroindustri, Pascapanen & Nilai Tambah Pangan',
    standardTools: 'Metode Hayami, Analisis Susut Pascapanen, Perencanaan Kapasitas, Quality Function Deployment (QFD), Linear Programming',
    redFlags: [
      'Mengabaikan faktor konversi bahan baku ke produk olahan pada metode Hayami.',
      'Tidak memasukkan sumbangan input lain (energi, kemasan, bahan penolong) atau menyamakan upah langsung dengan total biaya.',
      'Melupakan penyusutan bobot/mutu selama penyimpanan dan pengangkutan.',
    ],
    verificationStandard: 'Pastikan faktor konversi didapat dari uji timbang/pencatatan batch produksi nyata, pisahkan margin produk utama vs produk sampingan, dan verifikasi rendemen agronomis komoditas.',
  },
  {
    id: 'keuangan',
    cluster: 'Keuangan Agribisnis, Akuntansi Biaya & Pembiayaan Mikro',
    standardTools: 'Rasio Likuiditas/Solvabilitas/Profitabilitas, HPP/Activity-Based Costing, Analisis Risiko Kredit, Break-Even Analysis',
    redFlags: [
      'Menyusun laporan arus kas dan laba-rugi koperasi/UMKM tanpa pemisahan kas pribadi vs kas usaha.',
      'Mengabaikan biaya bunga efektif, masa tenggang (grace period) panen, dan biaya administrasi pembiayaan mikro/KUR.',
      'Menghitung HPP agroindustri tanpa alokasi biaya overhead pabrik.',
    ],
    verificationStandard: 'Audit rekonsiliasi catatan penjualan, piutang/ijon, dan saldo kas; pastikan seluruh rasio keuangan memakai periode tutup buku yang konsisten dan standar akuntansi koperasi/UMKM.',
  },
  {
    id: 'risiko',
    cluster: 'Manajemen Risiko & Peramalan Bisnis Pertanian',
    standardTools: 'VaR/CV, Monte Carlo, Matriks Risiko (HOR), ARIMA/SARIMA, Exponential Smoothing, ARCH/GARCH',
    redFlags: [
      'Melakukan peramalan ARIMA tanpa uji stasioneritas (ADF) dan diagnostik autokorelasi residual.',
      'Mengukur risiko produksi/harga hanya dari satu musim tanam tanpa data deret waktu yang memadai.',
      'Menentukan skor probabilitas dan dampak risiko tanpa referensi empiris atau panel pakar.',
    ],
    verificationStandard: 'Verifikasi panjang deret waktu, split train/test (MAPE/RMSE), uji diagnostik residual (Ljung-Box), dan jelaskan strategi mitigasi risiko yang realistis bagi petani kecil.',
  },
  {
    id: 'lingkungan',
    cluster: 'Ekonomi Sumberdaya Alam, Lingkungan & Keberlanjutan (ESG/EUDR)',
    standardTools: 'Contingent Valuation Method (CVM/WTP), Travel Cost, Hedonic Pricing, LCA, Indeks Keberlanjutan (RAPFISH/MDS)',
    redFlags: [
      'Pada WTP/CVM: desain skenario hipotetis ambigu sehingga memicu starting-point bias dan protest zeros yang tidak ditangani.',
      'Pada RAPFISH/MDS: pemberian skor atribut keberlanjutan tidak dilengkapi dasar ilmiah atau data lapangan terukur.',
      'Mengklaim kepatuhan ESG/ISPO/RSPO/EUDR hanya dari persepsi lisan tanpa verifikasi legalitas & ketertelusuran lahan.',
    ],
    verificationStandard: 'Periksa nilai Stress dan R2 pada MDS serta uji Monte Carlo; pastikan ketertelusuran geospasial dan bukti sertifikasi aktual untuk klaim keberlanjutan/emisi.',
  },
  {
    id: 'bioproduction',
    cluster: 'Smart Eco Bioproduction, Agronomi, Tanah & PHT',
    standardTools: 'Uji Beda / ANOVA / RAKL, Regresi Respons Pupuk, Korelasi Sifat Tanah-Hasil, Analisis Ambang Ekonomi PHT',
    redFlags: [
      'Menggunakan dosis pupuk/pestisida di atas atau jauh di bawah rekomendasi tanpa penjelasan agronomis maupun batas biologis.',
      'Mengabaikan perbedaan agroekosistem (sawah irigasi vs tadah hujan, umur tanaman tahunan, varietas).',
      'Mencampur analisis dampak ekologis (disbiosis/hama) dengan klaim kausalitas tanpa variabel kontrol cuaca/tanah.',
    ],
    verificationStandard: 'Bandingkan produktivitas hasil survei terhadap potensi genetik varietas, periksa kesesuaian satuan lokal (ru/bahu/tumbak), dan integrasikan indikator ekonomi dengan kaidah budidaya/PHT.',
  },
  {
    id: 'pemberdayaan',
    cluster: 'Pemberdayaan Masyarakat, Gender & Dinamika Desa',
    standardTools: 'Kualitatif Studi Kasus/Etnografi, Harvard Gender Framework, Participatory Rural Appraisal (PRA), Difference-in-Differences (DID)',
    redFlags: [
      'Mengklaim dampak program pemberdayaan tanpa kelompok kontrol atau baseline sebelum program.',
      'Tidak memisahkan peran, akses, dan kontrol sumberdaya berdasarkan gender dalam rumahtangga tani.',
      'Wawancara kualitatif kurang triangulasi sumber (hanya mengambil satu tokoh/ketua kelompok tani).',
    ],
    verificationStandard: 'Periksa kejenuhan data, matriks triangulasi informan kunci, serta bukti perubahan perilaku/kelembagaan (koperasi/Gapoktan/BUMDes) yang dapat diverifikasi.',
  },
  {
    id: 'pangan',
    cluster: 'Ketahanan Pangan, Gizi & Perdagangan Internasional Pertanian',
    standardTools: 'Pola Pangan Harapan (PPH), HFIAS/FVS, AIDS/QUAIDS Demand Model, RCA, EPD, Gravity Model',
    redFlags: [
      'Menghitung konsumsi/pengeluaran pangan rumahtangga tanpa memisahkan pangan produksi sendiri vs pembelian pasar.',
      'Pada RCA/EPD: menggunakan kode HS agregat terlalu luas sehingga tidak mencerminkan komoditas pertanian spesifik.',
      'Mengabaikan efek nilai tukar, tarif, atau hambatan non-tarif (SPS/EUDR) pada model perdagangan.',
    ],
    verificationStandard: 'Verifikasi konsistensi kode HS 4/6 digit dari UN Comtrade/BPS, kecukupan kalori-protein menurut AKG mutakhir, serta sumber data harga internasional.',
  },
  {
    id: 'digitalisasi',
    cluster: 'Smart Farming, Digitalisasi & Analitik Data Pertanian',
    standardTools: 'TAM/UTAUT (SEM-PLS), Machine Learning/Klasifikasi, GIS/Spatial Analysis, SIM Agribisnis, Text/Sentiment Analysis',
    redFlags: [
      'Mengklaim akurasi model prediksi/ML tinggi pada dataset sangat kecil tanpa cross-validation atau evaluasi overfitting.',
      'Pada studi GIS/pemetaan lahan: tidak mencantumkan resolusi citra, tanggal akuisisi, atau uji akurasi lapangan (ground truth).',
      'Mengukur adopsi platform agritech hanya dari kepemilikan aplikasi tanpa frekuensi pemakaian nyata.',
    ],
    verificationStandard: 'Periksa metrik validasi di luar sampel (confusion matrix/AUC/F1 atau RMSE), kualitas ground-truthing spasial, serta etika privasi data petani.',
  },
];

export const COMMODITY_BENCHMARKS: Record<
  string,
  { label: string; unit: string; minYield: number; maxYield: number; maxRc: number; note: string }
> = {
  padi: {
    label: 'Padi Sawah (GKP)',
    unit: 'ton/ha',
    minYield: 2.5,
    maxYield: 12,
    maxRc: 5.0,
    note: 'Potensi genetik GKP di Indonesia umumnya 4–9 ton/ha; di atas 12 ton/ha wajib diverifikasi bukti ubinan/nota timbang.',
  },
  sawit: {
    label: 'Kelapa Sawit Rakyat (TBS)',
    unit: 'ton/ha/thn',
    minYield: 5,
    maxYield: 35,
    maxRc: 6.0,
    note: 'TBS sawit rakyat rata-rata 12–22 ton/ha/thn; di atas 35 ton/ha/thn melampaui batas agronomis tanpa justifikasi khusus.',
  },
  kopi: {
    label: 'Kopi Robusta/Arabika (Green Bean)',
    unit: 'ton/ha/thn',
    minYield: 0.3,
    maxYield: 3.5,
    maxRc: 5.5,
    note: 'Produktivitas kopi rakyat umumnya 0,7–1,8 ton/ha/thn green bean; periksa apakah masih tercatat dalam bentuk gelondong basah.',
  },
  jagung: {
    label: 'Jagung Hibrida (Pipilan Kering)',
    unit: 'ton/ha',
    minYield: 2.0,
    maxYield: 13,
    maxRc: 5.0,
    note: 'Jagung pipilan kering rata-rata 5–9 ton/ha; waspadai salah konversi satuan ton vs karung.',
  },
  kakao: {
    label: 'Kakao Rakyat (Biji Kering)',
    unit: 'ton/ha/thn',
    minYield: 0.25,
    maxYield: 2.8,
    maxRc: 5.0,
    note: 'Produktivitas kakao rakyat umumnya 0,6–1,2 ton/ha/thn; periksa dosis pemupukan dan serangan PBK.',
  },
};

export const INITIAL_STUDENTS: StudentRecord[] = [
  {
    id: 'std-nadia-01',
    ownerId: 'demo',
    nim: '22/498112/PN/17842',
    name: 'Nadia Kartika Putri',
    concentration: 'Agribisnis',
    stage: 'Olah Data',
    thesisTitle: 'Analisis Efisiensi Teknis dan Determinan Adopsi Teknologi Smart Farming pada Usahatani Padi di Kabupaten Sleman',
    analysisCluster: 'Produksi & Efisiensi Teknis / Ekonomis',
    researchMethod: 'Stochastic Frontier Analysis (SFA) + Logit',
    progressPercent: 72,
    readinessScore: 76,
    readinessStatus: 'Revisi Minor',
    lastCheckInDate: '2026-12-17',
    nextTarget: 'Selesaikan uji LR gamma pada SFA dan marginal effects model Logit',
    daysSinceCheckIn: 4,
    createdAtIso: '2026-09-01T08:00:00Z',
    updatedAtIso: '2026-12-17T09:30:00Z',
  },
  {
    id: 'std-bagas-02',
    ownerId: 'demo',
    nim: '22/498204/PN/17891',
    name: 'Bagas Prakoso',
    concentration: 'Agribisnis',
    stage: 'Draft Bab IV-V',
    thesisTitle: 'Analisis Nilai Tambah dan Efisiensi Rantai Pasok Kopi Arabika Lereng Merapi Menggunakan Metode Hayami',
    analysisCluster: 'Pemasaran, Rantai Pasok & Rantai Nilai',
    researchMethod: 'Value Chain Mapping + Metode Hayami',
    progressPercent: 86,
    readinessScore: 88,
    readinessStatus: 'Layak Seminar / Sidang',
    lastCheckInDate: '2026-12-19',
    nextTarget: 'Simulasi sidang komprehensif dan finalisasi tabel susut pascapanen',
    daysSinceCheckIn: 2,
    createdAtIso: '2026-08-25T08:00:00Z',
    updatedAtIso: '2026-12-19T14:00:00Z',
  },
  {
    id: 'std-farah-03',
    ownerId: 'demo',
    nim: '22/499031/PN/17915',
    name: 'Farah Amalia Siregar',
    concentration: 'Ekonomi Pertanian',
    stage: 'Turun Lapang',
    thesisTitle: 'Dampak Kemitraan ISPO Terhadap Pendapatan dan Keberlanjutan Petani Kelapa Sawit Swadaya di Kabupaten Siak',
    analysisCluster: 'Adopsi Teknologi, Partisipasi & Keputusan Petani',
    researchMethod: 'Propensity Score Matching (PSM) + R/C Ratio',
    progressPercent: 48,
    readinessScore: 61,
    readinessStatus: 'Revisi Mayor',
    lastCheckInDate: '2026-11-30',
    nextTarget: 'Verifikasi ulang anomali produktivitas TBS pada responden R014–R022',
    daysSinceCheckIn: 21,
    createdAtIso: '2026-09-10T08:00:00Z',
    updatedAtIso: '2026-11-30T10:15:00Z',
  },
  {
    id: 'std-rafi-04',
    ownerId: 'demo',
    nim: '23/512044/PN/18102',
    name: 'Rafi Mahendra',
    concentration: 'Agribisnis',
    stage: 'Proposal',
    thesisTitle: 'Pengaruh Persepsi Nilai Keberlanjutan dan Label Hijau Terhadap Niat Beli Beras Organik pada Generasi Z',
    analysisCluster: 'Perilaku Konsumen, Digital Marketing & Manajemen Agribisnis',
    researchMethod: 'SEM-PLS (SmartPLS 4)',
    progressPercent: 31,
    readinessScore: 64,
    readinessStatus: 'Revisi Mayor',
    lastCheckInDate: '2026-12-03',
    nextTarget: 'Revisi uji validitas diskriminan (HTMT) dan tambah ukuran sampel minimal',
    daysSinceCheckIn: 18,
    createdAtIso: '2026-10-05T08:00:00Z',
    updatedAtIso: '2026-12-03T11:00:00Z',
  },
  {
    id: 'std-siti-05',
    ownerId: 'demo',
    nim: '22/497885/PN/17799',
    name: 'Siti Rahmawati',
    concentration: 'Ekonomi Pertanian',
    stage: 'Siap Sidang',
    thesisTitle: 'Daya Saing dan Dampak Kebijakan Pemerintah Terhadap Usahatani Bawang Merah di Kabupaten Bantul (Pendekatan PAM)',
    analysisCluster: 'Analisis Kebijakan, Strategi & Kelembagaan',
    researchMethod: 'Policy Analysis Matrix (PAM) + Analisis Sensitivitas',
    progressPercent: 94,
    readinessScore: 89,
    readinessStatus: 'Layak Seminar / Sidang',
    lastCheckInDate: '2026-12-20',
    nextTarget: 'Verifikasi sumber harga paritas FOB/CIF dan latihan pertanyaan killer',
    daysSinceCheckIn: 1,
    createdAtIso: '2026-08-18T08:00:00Z',
    updatedAtIso: '2026-12-20T16:20:00Z',
  },
  {
    id: 'std-dimas-06',
    ownerId: 'demo',
    nim: '23/511902/PN/18076',
    name: 'Dimas Aditya Wibowo',
    concentration: 'Agribisnis',
    stage: 'Olah Data',
    thesisTitle: 'Kelayakan Finansial dan Risiko Usaha Agroindustri Gula Semut Kelapa Berbasis Koperasi Tani di Kulon Progo',
    analysisCluster: 'Analisis Usahatani, Biaya & Kelayakan Investasi',
    researchMethod: 'NPV, IRR, Net B/C, Payback Period & Sensitivitas',
    progressPercent: 63,
    readinessScore: 71,
    readinessStatus: 'Revisi Minor',
    lastCheckInDate: '2026-12-13',
    nextTarget: 'Pisahkan biaya tunai vs TKDK dan tambahkan depresiasi tungku cetak',
    daysSinceCheckIn: 8,
    createdAtIso: '2026-09-14T08:00:00Z',
    updatedAtIso: '2026-12-13T13:10:00Z',
  },
];

export const INITIAL_WEEKLY_LOGS: WeeklyLogRecord[] = [
  {
    id: 'log-1',
    ownerId: 'demo',
    studentId: 'std-siti-05',
    weekNumber: 14,
    logDate: '2026-12-20',
    milestone: 'Finalisasi tabel PAM & sumber harga paritas impor BPS 2025',
    progressDelta: 6,
    blocker: 'Belum membandingkan sensitivitas kurs IDR/USD pada skenario pelemahan 10%',
    advisorNote: 'Lengkapi satu skenario sensitivitas kurs sebelum mendaftar sidang.',
    status: 'On Track',
    createdAtIso: '2026-12-20T16:20:00Z',
  },
  {
    id: 'log-2',
    ownerId: 'demo',
    studentId: 'std-bagas-02',
    weekNumber: 13,
    logDate: '2026-12-19',
    milestone: 'Perbaikan faktor konversi ceri kopi ke green bean metode Hayami',
    progressDelta: 8,
    blocker: 'Tidak ada kendala berarti',
    advisorNote: 'Sudah siap masuk tahap simulasi sidang internal.',
    status: 'On Track',
    createdAtIso: '2026-12-19T14:00:00Z',
  },
  {
    id: 'log-3',
    ownerId: 'demo',
    studentId: 'std-nadia-01',
    weekNumber: 12,
    logDate: '2026-12-17',
    milestone: 'Pembersihan data survei 95 petani padi dan konversi satuan lokal (ru/m2)',
    progressDelta: 7,
    blocker: 'Beberapa petani mencampur upah borongan panen dengan biaya benih',
    advisorNote: 'Pastikan pemisahan TKDK sebelum menjalankan Frontier 4.1 / R.',
    status: 'On Track',
    createdAtIso: '2026-12-17T09:30:00Z',
  },
  {
    id: 'log-4',
    ownerId: 'demo',
    studentId: 'std-dimas-06',
    weekNumber: 10,
    logDate: '2026-12-13',
    milestone: 'Input arus kas 10 tahun agroindustri gula semut',
    progressDelta: 5,
    blocker: 'Suku bunga diskonto masih memakai angka asumsi tanpa referensi KUR',
    advisorNote: 'Gunakan acuan suku bunga KUR mikro efektif dan tambahkan penyusutan aset.',
    status: 'Perlu Perhatian',
    createdAtIso: '2026-12-13T13:10:00Z',
  },
  {
    id: 'log-5',
    ownerId: 'demo',
    studentId: 'std-rafi-04',
    weekNumber: 8,
    logDate: '2026-12-03',
    milestone: 'Penyerahan draft Bab III dan kuesioner Likert 32 item',
    progressDelta: 4,
    blocker: 'Indikator reflektif dan formatif masih tertukar pada konstruk Green Trust',
    advisorNote: 'Belum ada kabar revisi selama 18 hari. Jadwalkan pemanggilan bimbingan.',
    status: 'Terlambat',
    createdAtIso: '2026-12-03T11:00:00Z',
  },
  {
    id: 'log-6',
    ownerId: 'demo',
    studentId: 'std-farah-03',
    weekNumber: 9,
    logDate: '2026-11-30',
    milestone: 'Tabulasi sementara survei 60 petani sawit swadaya',
    progressDelta: 3,
    blocker: 'Ditemukan nilai produksi TBS > 38 ton/ha/thn pada 4 responden',
    advisorNote: 'Wajib membawa bukti foto kuesioner/nota timbang RAM untuk verifikasi forensik.',
    status: 'Terlambat',
    createdAtIso: '2026-11-30T10:15:00Z',
  },
];

export const DEFAULT_DEFENSE_QUESTIONS: DefenseQuestion[] = [
  {
    id: 'dq-1',
    level: 'Konsep Dasar',
    focusArea: 'Presisi Terminologi Ekonomi Usahatani',
    question: 'Jelaskan secara tegas perbedaan antara penerimaan, pendapatan tunai, dan keuntungan usahatani dalam penelitian Anda, serta mengapa biaya tenaga kerja dalam keluarga (TKDK) wajib dipisahkan?',
    probeHint: 'Uji apakah mahasiswa mencampur biaya eksplisit (tunai) dan biaya implisit (diperhitungkan).',
  },
  {
    id: 'dq-2',
    level: 'Konsep Dasar',
    focusArea: 'Elastisitas vs Return to Scale',
    question: 'Jika koefisien input pupuk pada model Cobb-Douglas Anda sebesar 0,42 dan signifikan, apa arti ekonomisnya bagi petani — apakah berarti menambah pupuk 10% pasti menaikkan keuntungan?',
    probeHint: 'Bedakan elastisitas produksi fisik terhadap marginal value product (MVP) dibanding harga input (MFC).',
  },
  {
    id: 'dq-3',
    level: 'Konsep Dasar',
    focusArea: 'Korelasi vs Kausalitas',
    question: 'Bukti teoretis dan empiris apa yang membedakan temuan Anda sebagai hubungan kausal, bukan sekadar korelasi semu akibat variabel yang tidak teramati (unobserved heterogeneity)?',
    probeHint: 'Uji pemahaman mahasiswa atas mekanisme ekonomi serta batasan data cross-section.',
  },
  {
    id: 'dq-4',
    level: 'Celah Metodologi',
    focusArea: 'Spesifikasi Model & Endogenitas',
    question: 'Mengapa Anda memilih alat analisis tersebut dan bagaimana Anda meyakinkan penguji bahwa tidak terjadi bias seleksi atau kesalahan spesifikasi model ketika menghubungkan adopsi teknologi dengan pendapatan petani?',
    probeHint: 'Periksa pemahaman Marginal Effects, LR test, PSM/ESR, atau syarat Outer/Inner model.',
  },
  {
    id: 'dq-5',
    level: 'Celah Metodologi',
    focusArea: 'Kecukupan Sampel & Kriteria Purposive',
    question: 'Atas dasar matematis apa ukuran sampel Anda dianggap cukup untuk menaksir seluruh parameter model? Mengapa kriteria purposive tidak mendistorsi keterwakilan populasi?',
    probeHint: 'Periksa rasio sampel terhadap parameter/indikator serta potensi survivorship bias.',
  },
  {
    id: 'dq-6',
    level: 'Celah Metodologi',
    focusArea: 'Validitas Instrumen & Uji Diagnostik',
    question: 'Uji diagnostik atau prasyarat model mana yang paling rawan dilanggar pada dataset Anda (heteroskedastisitas, multikolinearitas, autokorelasi, HTMT, atau CR AHP), dan bagaimana Anda memperbaikinya?',
    probeHint: 'Pastikan mahasiswa tahu konsekuensi statistik jika asumsi dilanggar dan bukan sekadar menghafal angka cut-off.',
  },
  {
    id: 'dq-7',
    level: 'Celah Metodologi',
    focusArea: 'Uji Sensitivitas & Ketahanan Hasil',
    question: 'Jika harga jual komoditas turun 15% atau biaya pupuk non-subsidi naik 20%, apakah kesimpulan utama penelitian Anda tetap bertahan? Di mana bukti uji sensitivitas atau robustness check-nya?',
    probeHint: 'Menguji apakah kesimpulan masih valid di bawah guncangan pasar nyata di Indonesia.',
  },
  {
    id: 'dq-8',
    level: 'Verifikasi Lapangan',
    focusArea: 'Keaslian Data & Satuan Lokal',
    question: 'Pada responden nomor 14 dan 22, bagaimana Anda mengonversi satuan luas lahan dan hasil panen lokal ke kg/ha, serta mekanisme penjualan nyata apa yang terjadi saat survei (tebasan, tengkulak, atau koperasi)?',
    probeHint: 'Menguji apakah mahasiswa benar-benar turun lapangan dan menghitung sendiri data mentahnya.',
  },
  {
    id: 'dq-9',
    level: 'Verifikasi Lapangan',
    focusArea: 'Anomali Biaya Nol & Penyusutan Aset',
    question: 'Apakah ada responden yang melaporkan biaya tenaga kerja, sewa lahan, atau penyusutan alat sebesar nol? Bagaimana Anda memverifikasi bahwa itu bukan kelalaian saat wawancara atau salah input Excel?',
    probeHint: 'Periksa pencatatan aset tetap, umur ekonomis sprayer/alsintan, dan sewa lahan milik sendiri.',
  },
  {
    id: 'dq-10',
    level: 'Verifikasi Lapangan',
    focusArea: 'Realisme Rekomendasi Kebijakan',
    question: 'Jika Anda diberi waktu 5 menit di depan Kepala Dinas Pertanian atau ketua Gapoktan, satu intervensi konkret apa yang paling layak anggaran dari temuan Anda — dan siapa pihak yang menanggung risikonya?',
    probeHint: 'Tolak saran klise ("pemerintah harus meningkatkan penyuluhan"); tuntut rekomendasi yang berpijak pada angka lapangan.',
  },
];

export const SAMPLE_FORENSIC_CSV = `id,nama_petani,nik,no_hp,luas_ha,produksi_kg,pupuk_kg,harga_jual,biaya_total,likert_1,likert_2,likert_3,likert_4,likert_5
R001,Suyatno,3404011203780001,08123456001,0.50,3200,150,6200,8200000,4,5,4,4,5
R002,Wagino,3404011405810002,08123456002,0.75,4950,220,6150,11500000,5,4,4,5,4
R003,Tukimin,3404011506750003,08123456003,0.40,2560,110,6250,6900000,3,4,4,3,4
R004,Hartono,3404011909820004,08123456004,1.00,15800,0,6200,9800000,5,5,5,5,5
R005,Mulyadi,3404012202790005,08123456005,0.60,3900,180,6200,9400000,4,4,4,4,4
R006,Slamet,3404012507740006,08123456006,0.50,3180,145,6200,4100000,3,3,3,3,3
R007,Pairin,3404012808800007,08123456007,0.80,5200,240,6200,12400000,4,5,4,3,4
R008,Gimin,3404013001760008,08123456008,0.50,3200,150,6200,8200000,4,5,4,4,5
R009,Ngadino,3404010504850009,08123456009,0.65,4120,195,6200,10100000,2,2,2,2,2
R010,Paiman,3404010811770010,08123456010,1.20,7650,350,6200,17800000,4,4,5,4,4
R011,Sarmidi,3404011103830011,08123456011,0.55,3490,165,6200,8600000,4,3,4,4,5
R012,Karsono,3404011607720012,08123456012,0.70,4550,210,6200,10900000,5,5,5,5,5
R013,Darsono,3404012010780013,08123456013,0.45,2880,130,6200,7200000,3,4,3,4,4
R014,Subardi,3404012301840014,08123456014,0.50,7400,900,6200,0,4,4,4,4,4
R015,Warno,3404012705790015,08123456015,0.90,5900,260,6200,14100000,4,5,4,4,3`;

export const SAMPLE_THESIS_DRAFT = `Judul: Analisis Efisiensi Teknis dan Determinan Adopsi Teknologi Smart Farming pada Usahatani Padi di Kabupaten Sleman

BAB I Pendahuluan:
Produktivitas padi di Kabupaten Sleman mengalami fluktuasi selama 2021-2025 sementara biaya tenaga kerja pertanian meningkat 18%. Penelitian ini bertujuan: (1) menganalisis efisiensi teknis usahatani padi, dan (2) mengidentifikasi faktor yang memengaruhi keputusan petani mengadopsi teknologi smart farming (sensor kelembaban dan drone semprot).

BAB III Metodologi:
Sampel ditentukan secara purposive sebanyak 95 petani padi di Kecamatan Seyegan dan Godean. Untuk tujuan (1) digunakan estimasi regresi OLS fungsi produksi Cobb-Douglas untuk mengukur tingkat efisiensi teknis tiap petani. Untuk tujuan (2) digunakan regresi linear berganda dengan variabel dependen dummy (1 = mengadopsi, 0 = tidak mengadopsi). Biaya usahatani dihitung dengan menjumlahkan seluruh biaya pupuk, benih, pestisida, dan estimasi upah keluarga menjadi satu total biaya tanpa pemisahan tunai/diperhitungkan.`;

export const CURRICULUM_DATA = {
  epaUgm2026: {
    programName: 'Ekonomi Pertanian dan Agribisnis (EPA) — S1',
    faculty: 'Departemen Sosial Ekonomi Pertanian, Fakultas Pertanian UGM',
    accreditation: 'Unggul (SK BAN-PT 6549/SK/BAN-PT/Ak.KP/S/XI/2024)',
    sksRange: '144–155 SKS (8 semester normal, maks. 14 semester)',
    distinctiveness: [
      'Bahan kajian unggulan Smart Eco Bioproduction lintas agronomi, tanah, mikrobiologi, dan proteksi tanaman.',
      'Dua konsentrasi/minat studi: Ekonomi Pertanian dan Agribisnis.',
      'Mata kuliah penciri Koperasi Pertanian yang selaras dengan filosofi kerakyatan.',
      'Pembaruan 2024–2026 menambahkan Kecerdasan Artifisial Untuk Pertanian (PNKF262601), Humaniora Digital, dan Sustainable Future Skills.',
    ],
    sdgs: ['SDG 1 Tanpa Kemiskinan', 'SDG 2 Tanpa Kelaparan', 'SDG 8 Pekerjaan Layak', 'SDG 12 Konsumsi Bertanggung Jawab', 'SDG 13 Iklim', 'SDG 15 Ekosistem Daratan', 'SDG 17 Kemitraan'],
    graduateProfiles: [
      { code: 'Profil A', title: 'Manajer pemula di perusahaan agribisnis' },
      { code: 'Profil B', title: 'Wirausahawan di bidang agribisnis' },
      { code: 'Profil C', title: 'Aparatur pemerintah bidang sosial ekonomi pertanian' },
      { code: 'Profil D', title: 'Peneliti muda ekonomi pertanian dan agribisnis' },
      { code: 'Profil E', title: 'Konsultan & penggerak pemberdayaan masyarakat' },
    ],
    cpl: [
      { code: 'CPL-1 (S1)', desc: 'Sikap Pancasilais dan kesadaran terhadap kepentingan bangsa & negara.' },
      { code: 'CPL-2 (S2)', desc: 'Jujur, bertanggung jawab, percaya diri, beretika, dan pembelajar sepanjang hayat.' },
      { code: 'CPL-3 (P1)', desc: 'Konsep teoritis biologi, budidaya, tanah, klimatologi, dan sosek pertanian terpadu.' },
      { code: 'CPL-4 (P2)', desc: 'Wawasan faktual sistem pertanian tropis, kearifan lokal, dan agribisnis berkelanjutan.' },
      { code: 'CPL-5 (P3)', desc: 'Teori, metodologi, perancangan operasional, dan alat analisis ekonomi pertanian & agribisnis.' },
      { code: 'CPL-6 (KU1)', desc: 'Pemikiran logis, kritis, sistematis, inovatif berbantuan teknologi informasi dalam dokumen saintifik.' },
      { code: 'CPL-7 (KU2)', desc: 'Jejaring kerja, supervisi, evaluasi, dan pengambilan keputusan mandiri maupun kelompok.' },
      { code: 'CPL-8 (KK1)', desc: 'Aplikasi teori ekonomi pertanian & agribisnis dalam usaha berkelanjutan berbasis teknologi.' },
      { code: 'CPL-9 (KK2)', desc: 'Identifikasi & pemecahan masalah usaha pertanian melalui analisis data, kelembagaan, dan sosek.' },
      { code: 'CPL-10 (KK3)', desc: 'Analisis potensi pasar, manajemen risiko, dan pertanian terpadu berkelanjutan.' },
      { code: 'CPL-11 (KK4)', desc: 'Negosiasi dan komunikasi efektif dengan pemangku kepentingan pertanian & agribisnis.' },
    ],
    partners: [
      'Perum BULOG Kanwil DIY',
      'PT Pertamina Hulu Rokan',
      'PPTK Gambung',
      'PT Natural Nusantara',
      'Perum Perhutani',
      'Bank BPD DIY',
      'Bank BRI Kanwil DIY',
      'Dinas Pertanian & Ketahanan Pangan DIY',
      'PTPN IV (PT Palm Co)',
      'BPS Kabupaten Magelang',
      'Dinas Pertanian, Pangan & Perikanan Sleman',
      'PT Erista Garden Asri',
    ],
    thesisCourses: [
      { code: 'PNEA262401', name: 'Ekonometrika & Praktikum', sks: '2/1' },
      { code: 'PNKF262402', name: 'Metodologi Penelitian Pertanian', sks: '2/0' },
      { code: 'PNEA262501', name: 'Aplikasi Metodologi Penelitian Sosek', sks: '1/0' },
      { code: 'PNDS262501', name: 'Pengkajian Sosial Ekonomi Pertanian', sks: '2/0' },
      { code: 'PNEA262503', name: 'Analisis Bisnis & Proyek Pertanian', sks: '2/1' },
      { code: 'PNKF262601', name: 'Kecerdasan Artifisial Untuk Pertanian', sks: '2/0' },
      { code: 'PNAS262701', name: 'Seminar', sks: '0/1' },
      { code: 'PNAS262702', name: 'Skripsi', sks: '0/6' },
    ],
  },
  crossUniversitySynthesis: {
    overview: 'Sintesis 3 kurikulum rujukan lintas-universitas (2 PDF + 1 CSV) yang memperluas kerangka berpikir, metodologi, dan cakupan kompetensi AgriProf Co-Pilot.',
    comparison: [
      {
        id: 'ugm2026',
        label: 'Universitas #1 — EPA UGM (2026)',
        source: 'Dokumen Kurikulum EPA FPN UGM 2026 (PDF, 71 hlm)',
        totalSks: '144–155 SKS',
        wajibVsPilihan: 'Struktur 8 sem normal (maks. 14 sem), dua minat: Ekonomi Pertanian & Agribisnis, maks. 20 SKS luar kampus',
        strength: 'Smart Eco Bioproduction, Ekonometrika terapan, AI untuk Pertanian, Humaniora Digital, Sustainable Future Skills, Koperasi Pertanian, 7 SDGs & 15 mitra magang berdampak.',
        uniqueCourses: 'PNKF262601 AI Untuk Pertanian, Pengendalian Pencemaran (Disbiosis Ekologis), Koperasi Pertanian, Keterampilan Masa Depan Berkelanjutan.',
      },
      {
        id: 'k2021',
        label: 'Universitas #2 — Prodi Agribisnis (2021)',
        source: 'Kurikulum-2021 Fakultas Pertanian Prodi Agribisnis (PDF, 3 hlm)',
        totalSks: '±144 SKS (117 SKS Wajib + Pilihan)',
        wajibVsPilihan: '117 SKS Wajib tersebar Sem 1–8 (termasuk KKN 4, Magang 2, Semprop 1, Semhas 1, Skripsi 4) ditambah paket MK Pilihan tiap peminatan',
        strength: 'Agribisnis kerakyatan, pembangunan perdesaan, kewirausahaan sosial, gender, pembiayaan mikro, manajemen risiko, peramalan bisnis, dan evaluasi pemberdayaan.',
        uniqueCourses: 'Konsep & Etika Agribisnis Kerakyatan, Gender & Pembangunan Agribisnis, Perbankan & Pembiayaan Mikro, Peramalan Bisnis, Dinamika Desa, Politik & Kedaulatan Pangan.',
      },
      {
        id: 'book1',
        label: 'Universitas #3 — Tabel 5.a Kurikulum (CSV)',
        source: 'Book1_b2392ed4.csv (kode UNP/FMA/KIM/AGB)',
        totalSks: '144 SKS Tamat',
        wajibVsPilihan: '124 SKS Wajib (42 MK, 2.135 jam) + 20 SKS Pilihan/MBKM (dari 15 MK / 44 SKS ditawarkan termasuk Magang 4 SKS)',
        strength: 'Fondasi sains & kuantitatif kuat sejak Sem 1 (Pengantar Coding, Kalkulus, Kimia, Fisika), akuntansi biaya, hukum/etika bisnis, digital marketing, pascapanen, dan gizi-pangan.',
        uniqueCourses: 'UNP1.60.1102 Pengantar Coding, Akuntansi Biaya, Hukum & Etika Bisnis, Digital Pemasaran, Sistem Pengelolaan Pascapanen, Gizi & Pangan, PHT.',
      },
    ],
    pillars: [
      {
        num: '01',
        title: 'Ekonomi Pertanian & Ekonometrika Terapan',
        sources: 'UGM 2026 · K-2021 · CSV',
        scope: 'Cobb-Douglas, SFA/DEA, Logit/Probit, PSM/DID/IV, PAM, AHP/ISM, SEM-PLS, hingga peramalan bisnis.',
      },
      {
        num: '02',
        title: 'Smart Eco Bioproduction & Ekologi',
        sources: 'UGM 2026 · K-2021 · CSV',
        scope: 'Agronomi, ilmu tanah, mikrobioma, PHT, disbiosis ekologis, klimatologi, dan sertifikasi ESG/ISPO/RSPO/EUDR.',
      },
      {
        num: '03',
        title: 'Agribisnis Kerakyatan, Gender & Pemberdayaan',
        sources: 'UGM 2026 · K-2021',
        scope: 'Koperasi/BUMDes, kewirausahaan sosial, gender dalam agribisnis, dinamika desa, dan evaluasi program pemberdayaan.',
      },
      {
        num: '04',
        title: 'Keuangan, Akuntansi Biaya, Risiko & Hukum',
        sources: 'K-2021 · CSV',
        scope: 'NPV/IRR/B/C, pemisahan biaya eksplisit vs TKDK, akuntansi biaya, pembiayaan mikro, manajemen risiko, serta hukum & etika kontrak.',
      },
      {
        num: '05',
        title: 'Rantai Nilai, Pascapanen, Gizi & Perdagangan',
        sources: 'UGM 2026 · K-2021 · CSV',
        scope: 'Metode Hayami, margin pemasaran, farmer\'s share, susut pascapanen, gizi & kedaulatan pangan, serta perdagangan internasional.',
      },
      {
        num: '06',
        title: 'Digitalisasi, Komputasi & AI Pertanian',
        sources: 'UGM 2026 · K-2021 · CSV',
        scope: 'Pengantar coding, aplikasi komputer, SIM agribisnis, digital marketing, smart farming, AI pertanian, dan humaniora digital.',
      },
      {
        num: '07',
        title: 'Kurikulum OBE & Tata Kelola Akademik',
        sources: 'UGM 2026 · K-2021 · CSV',
        scope: 'Penyelarasan CPL, perbandingan struktur Wajib vs Pilihan/MBKM, konversi SKS ke jam belajar, dan pemetaan SDGs.',
      },
    ],
  },
  curriculum2021: {
    title: 'Kurikulum 2021 — Prodi Agribisnis (Acuan #2)',
    note: 'Nama perguruan tinggi tidak tercantum eksplisit pada PDF Kurikulum-2021; data dirangkum apa adanya dari 3 halaman tabel struktur semester.',
    totalWajibSks: 117,
    semesterSummary: [
      { semester: 'Sem 1', wajib: '21 SKS (9 MK)', pilihan: '0 SKS', highlight: 'Kewarganegaraan, Agronomi, Pengantar Ilmu Pertanian, Matematika Agribisnis, Sosiologi Pertanian' },
      { semester: 'Sem 2', wajib: '22 SKS (8 MK)', pilihan: '0 SKS', highlight: 'Agribisnis & Kewirausahaan, Ilmu Tanah, Perlindungan Tanaman, English For Agriculture, Ekonomi Mikro' },
      { semester: 'Sem 3', wajib: '21 SKS (8 MK)', pilihan: '9 SKS ditawarkan (3 MK)', highlight: 'Etika Agribisnis Kerakyatan, Akuntansi, Ekonomi Manajerial, Manajemen Usahatani, Ekologi Manusia (P)' },
      { semester: 'Sem 4', wajib: '21 SKS (7 MK)', pilihan: '9 SKS ditawarkan (pilih 3 SKS)', highlight: 'Analisis Kelayakan, Ekonometrika, Kewirausahaan Sosial, Sistem Usahatani Terpadu, Produksi Tanaman (P)' },
      { semester: 'Sem 5', wajib: '6 SKS (3 MK)', pilihan: '15 SKS ditawarkan (6 MK)', highlight: 'Pengembangan Wilayah, Perdagangan Internasional, Kelembagaan & Kepemimpinan (P), Perilaku Konsumen (P)' },
      { semester: 'Sem 6', wajib: '14 SKS (5 MK)', pilihan: '33 SKS ditawarkan (12 MK)', highlight: 'Praksis Agribisnis Kerakyatan, Rencana Bisnis, Manajemen Risiko (P), Peramalan Bisnis (P), Perbankan Mikro (P), Kedaulatan Pangan (P)' },
      { semester: 'Sem 7', wajib: '6 SKS (2 MK)', pilihan: '17 SKS ditawarkan (6 MK)', highlight: 'KKN (4 SKS), Magang (2 SKS), Gender & Pembangunan (P), Dinamika Desa (P), Evaluasi Pemberdayaan (P)' },
      { semester: 'Sem 8', wajib: '6 SKS (3 MK)', pilihan: '0 SKS', highlight: 'Seminar Proposal Penelitian (1 SKS), Seminar Hasil Penelitian (1 SKS), Skripsi (4 SKS)' },
    ],
    distinctiveStrengths: [
      'Menekankan perspektif Agribisnis Kerakyatan, Kewirausahaan Sosial, Gender, dan Dinamika Pembangunan Desa.',
      'Menyertakan Perbankan & Pembiayaan Mikro, Manajemen Risiko, serta Peramalan Bisnis untuk kelayakan usaha nyata.',
      'Memisahkan tahap Seminar Proposal (1 SKS), Seminar Hasil (1 SKS), dan Skripsi (4 SKS) secara jelas pada Semester 8.',
    ],
  },
  book1Breakdown: {
    title: 'Rekapitulasi Kurikulum Book1.csv (Wajib vs Pilihan)',
    totalGraduateSks: 144,
    wajibTotal: 124,
    wajibCount: 42,
    wajibHours: 2135,
    wajibBreakdown: [
      { category: 'Kuliah / Responsi / Tutorial Wajib (Sem 1–5)', sks: 109 },
      { category: 'Seminar / Skripsi Wajib (Sem 7 — 272 jam)', sks: 6 },
      { category: 'Praktikum / Praktik Lapangan / KKN Wajib', sks: 9 },
    ],
    wajibByUnit: [
      { unit: 'MKU Wajib Tk. Universitas', sks: 22 },
      { unit: 'MK Wajib Tk. Fakultas', sks: 18 },
      { unit: 'MK Wajib Tk. Prodi', sks: 84 },
    ],
    wajibBySemester: [
      { semester: 'Sem 1', courses: 8, sks: 25, note: 'Termasuk Pengantar Coding (3), Kalkulus (4), Kimia & Biologi Umum' },
      { semester: 'Sem 2', courses: 8, sks: 21, note: 'Fisika Umum, Dasar Sains, Manajemen & Pemasaran Agribisnis, Psikologi' },
      { semester: 'Sem 3', courses: 8, sks: 22, note: 'Bahasa Asing Pilihan, Hukum & Etika Bisnis, Riset Operasi, Aplikasi Komputer' },
      { semester: 'Sem 4', courses: 8, sks: 24, note: 'Koperasi, Perencanaan Wilayah Perdesaan, Keuangan & Akuntansi Agribisnis (4)' },
      { semester: 'Sem 5', courses: 8, sks: 24, note: 'Ilmu Usahatani, Ekonomi Produksi, Metpen, Kelayakan Bisnis, Akuntansi Biaya' },
      { semester: 'Sem 7', courses: 2, sks: 8, note: 'KKN (2 SKS / 91 jam) & Skripsi (6 SKS / 272 jam)' },
    ],
    pilihanTotal: 20,
    pilihanOfferedCount: 15,
    pilihanOfferedSks: 44,
    pilihanOfferedNote: '15 MK pilihan ditawarkan setara 44 SKS (33 SKS teori + 11 SKS praktik/magang, 939 jam). Baris header file tertulis "20 sks dari 33 sks" karena hanya menghitung kolom teori.',
    pilihanNote: 'Mahasiswa mengambil minimal 20 SKS mata kuliah pilihan / konversi MBKM (Magang 4 SKS / 181 jam termasuk dalam daftar pilihan pada Tabel 5.a).',
  },
  grants: [
    {
      name: 'BIMA / DRTPM Kemdiktisaintek',
      focus: 'Penelitian Dasar, Terapan, & Hilirisasi Pangan Strategis',
      tkt: 'TKT 1–6',
      fit: 'Sangat cocok untuk skema kolaborasi skripsi mahasiswa & publikasi Sinta 1–2 / Scopus Q2.',
    },
    {
      name: 'RISPRO LPDP',
      focus: 'Riset Inovatif Produktif Ketahanan Pangan & Bioekonomi',
      tkt: 'TKT 4–8',
      fit: 'Fokus adopsi teknologi smart farming, rantai nilai digital, dan kemitraan industri.',
    },
    {
      name: 'BPDPKS (Perkebunan Sawit)',
      focus: 'Keberlanjutan ISPO/RSPO, EUDR & Kelembagaan Sawit Rakyat',
      tkt: 'TKT 3–7',
      fit: 'Relevan untuk riset efisiensi, biaya transaksi kemitraan, dan forensik data petani swadaya.',
    },
    {
      name: 'ACIAR / Hibah Internasional',
      focus: 'Climate-Smart Agriculture, Rural Livelihoods & Global Value Chains',
      tkt: 'TKT 2–6',
      fit: 'Cocok untuk manuskrip target Food Policy, Agricultural Systems, dan World Development.',
    },
  ],
};

export const SYSTEM_PROMPTS_LIBRARY = [
  {
    code: 'Prompt A',
    title: 'Master Persona & Guardrails (Global Prefix)',
    role: 'DNA Profesor Agribisnis',
    summary: 'Menegakkan ketajaman analitis setara Guru Besar, prinsip anti-halusinasi [PERLU VERIFIKASI DATA/REFERENSI], presisi terminologi agribisnis, dan larangan menulis ulang bab skripsi mahasiswa secara utuh.',
  },
  {
    code: 'Prompt B',
    title: 'Modul Thesis Auditor (Pemeriksa Skripsi)',
    role: 'Penguji & Pembimbing Metodologi',
    summary: 'Audit berurutan 5 tahap: koherensi benang merah, kelayakan sampling & model, kewajaran satuan lokal & biaya usahatani, konsistensi sitasi, serta skor rubrik 0–100 dan output A–F.',
  },
  {
    code: 'Prompt C',
    title: 'Modul Manuscript Peer-Reviewer',
    role: 'Senior Reviewer Q1/Q2 & Sinta 1–2',
    summary: 'Dual-mode: Reviewer #2 (ketat, cari pemicu desk-reject & endogenitas) vs Developmental Editor (konstruktif, penguatan argumen dan rekomendasi target jurnal).',
  },
  {
    code: 'Prompt D',
    title: 'Modul Academic Sparring Partner',
    role: 'Rekan Diskusi Anti-Yes-Man',
    summary: 'Berperan sebagai devil\'s advocate dari minimal 2 mazhab teori berbeda (mis. Neoklasik vs New Institutional Economics / Williamson & Ostrom), menguji asumsi tersembunyi, dan menawarkan sintesis konstruktif.',
  },
  {
    code: 'Prompt E',
    title: 'Modul Forensik Data Survei Lapangan',
    role: 'Detektor Anomali & Kuesioner Fiktif',
    summary: 'Pemeriksaan statistik (Benford, CV, duplikat, straight-lining) serta kewajaran agronomi (produktivitas, dosis pupuk, HOK, R/C) dan anonimisasi PII sebelum proses cloud.',
  },
];

export const SPARRING_LENS_OPTIONS: string[] = [
  'Neoklasik vs New Institutional Economics (Williamson)',
  'Efisiensi Pasar vs Struktur Oligopsoni & Ekonomi Politik',
  'Intensifikasi Produksi vs Keberlanjutan Ekologi (Smart Eco)',
  'Tata Kelola Bersama (Ostrom) vs Privatisasi / Intervensi Negara',
  'Rasionalitas Ekonomi vs Behavioral Agricultural Economics',
  'Kedaulatan Pangan Lokal vs Integrasi Perdagangan Global',
  'Agribisnis Korporasi vs Agribisnis Kerakyatan & Koperasi',
  'Digitalisasi & Otomasi vs Inklusi Petani Kecil & Tenaga Kerja',
  'Pertumbuhan Nilai Tambah vs Keadilan Gender & Aset Pedesaan',
  'Kepatuhan Sertifikasi (ESG/EUDR) vs Daya Saing Biaya Petani Swadaya',
];

const CLUSTER_DEFENSE_BANK: Record<string, DefenseQuestion[]> = {
  usahatani: [
    {
      id: 'bk-u1',
      level: 'Konsep Dasar',
      focusArea: 'Pemisahan Biaya Eksplisit vs Implisit',
      question: 'Jelaskan perbedaan antara penerimaan, pendapatan tunai, dan keuntungan usahatani dalam analisis Anda, serta mengapa biaya tenaga kerja dalam keluarga (TKDK) wajib dipisahkan.',
      probeHint: 'Pastikan Anda dapat menunjuk baris biaya tunai, penyusutan alat, sewa lahan sendiri, dan TKDK pada tabel perhitungan.',
    },
    {
      id: 'bk-u2',
      level: 'Celah Metodologi',
      focusArea: 'Discount Rate & Analisis Sensitivitas',
      question: 'Apa dasar penentuan tingkat suku bunga diskonto pada perhitungan NPV/IRR Anda, dan skenario penurunan harga atau produksi apa yang paling realistis untuk uji sensitivitas?',
      probeHint: 'Kaitkan discount rate dengan suku bunga riil/KUR yang berlaku dan sertakan biaya TBM jika tanaman tahunan.',
    },
    {
      id: 'bk-u3',
      level: 'Verifikasi Lapangan',
      focusArea: 'Bukti Nota & Satuan Lokal',
      question: 'Bagaimana Anda mengonversi satuan luas lahan dan hasil panen lokal responden ke hektar/kg, serta bukti catatan biaya apa yang Anda periksa saat wawancara di lapangan?',
      probeHint: 'Siapkan contoh perhitungan riil dari salah satu responden sampel Anda.',
    },
  ],
  produksi: [
    {
      id: 'bk-p1',
      level: 'Konsep Dasar',
      focusArea: 'Interpretasi Elastisitas Produksi',
      question: 'Apa makna ekonomi koefisien regresi fungsi produksi Cobb-Douglas terhadap skala usaha (increasing, constant, atau decreasing return to scale)?',
      probeHint: 'Siapkan nilai jumlah elastisitas input dan arti praktisnya bagi keputusan penambahan pupuk atau tenaga kerja.',
    },
    {
      id: 'bk-p2',
      level: 'Celah Metodologi',
      focusArea: 'OLS vs Frontier (SFA/DEA)',
      question: 'Mengapa Anda menggunakan pendekatan frontier (SFA/DEA) dibanding OLS biasa, dan apa hasil uji gamma atau asumsi CRS/VRS pada model Anda?',
      probeHint: 'Jelaskan perbedaan rata-rata produksi (OLS) dengan batas produksi maksimum (frontier).',
    },
    {
      id: 'bk-p3',
      level: 'Verifikasi Lapangan',
      focusArea: 'Keseragaman Satuan Input',
      question: 'Apakah seluruh input benih, pupuk, dan pestisida di lapangan sudah dikonversi ke satuan baku yang sama? Bagaimana cara Anda menangani perbedaan merk/kandungan pupuk?',
      probeHint: 'Tunjukkan catatan konversi dari satuan lokal (karung/sak/botol) ke kilogram atau liter.',
    },
  ],
  adopsi: [
    {
      id: 'bk-a1',
      level: 'Konsep Dasar',
      focusArea: 'Variabel Dependen Biner',
      question: 'Mengapa model regresi linear berganda (OLS) tidak tepat untuk menjelaskan keputusan biner petani (mengadopsi vs tidak mengadopsi)?',
      probeHint: 'Kaitkan dengan masalah probabilitas di luar rentang 0–1 dan heteroskedastisitas.',
    },
    {
      id: 'bk-a2',
      level: 'Celah Metodologi',
      focusArea: 'Marginal Effects & Bias Seleksi',
      question: 'Bagaimana interpretasi besaran pengaruh menggunakan Marginal Effects (dy/dx), dan apakah Anda sudah mempertimbangkan potensi bias seleksi antara peserta dan non-peserta?',
      probeHint: 'Bahas Goodness-of-Fit (Pseudo R2 / Hosmer-Lemeshow) dan kemungkinan kontrol seleksi (PSM/ESR).',
    },
    {
      id: 'bk-a3',
      level: 'Verifikasi Lapangan',
      focusArea: 'Realitas Adopsi di Lapangan',
      question: 'Bagaimana Anda membedakan petani yang sekadar mencoba teknologi sekali karena bantuan proyek dengan petani yang benar-benar mengadopsi secara berkelanjutan?',
      probeHint: 'Siapkan kriteria operasional variabel adopsi yang dipakai dalam kuesioner.',
    },
  ],
  pemasaran: [
    {
      id: 'bk-m1',
      level: 'Konsep Dasar',
      focusArea: 'Margin Pemasaran vs Farmer\'s Share',
      question: 'Mengapa margin pemasaran yang besar belum tentu berarti pasar tidak efisien, dan bagaimana hubungan antara margin pemasaran dengan farmer\'s share?',
      probeHint: 'Rinci komponen biaya pengangkutan, pengemasan, sortasi, dan risiko susut bobot.',
    },
    {
      id: 'bk-m2',
      level: 'Celah Metodologi',
      focusArea: 'Penelusuran Rantai (Forward Tracing)',
      question: 'Bagaimana Anda memastikan kesetaraan mutu/grade dan titik transaksi saat membandingkan harga di tingkat petani, pengumpul, hingga konsumen?',
      probeHint: 'Jelaskan apakah data pedagang diperoleh langsung melalui wawancara berantai.',
    },
    {
      id: 'bk-m3',
      level: 'Verifikasi Lapangan',
      focusArea: 'Praktik Transaksi Nyata',
      question: 'Apakah ada praktik sistem tebasan, ijon, atau potongan timbangan di lokasi penelitian? Bagaimana hal tersebut memengaruhi harga bersih yang diterima petani?',
      probeHint: 'Sertakan temuan spesifik dari wawancara petani dan pedagang pengumpul.',
    },
  ],
  kebijakan: [
    {
      id: 'bk-k1',
      level: 'Konsep Dasar',
      focusArea: 'Harga Privat vs Harga Sosial',
      question: 'Jelaskan perbedaan mendasar antara harga privat (pasar) dan harga sosial (border/parity price) dalam Policy Analysis Matrix (PAM) atau analisis kebijakan Anda.',
      probeHint: 'Siapkan sumber harga paritas (FOB/CIF) dan asumsi nilai tukar bayangan.',
    },
    {
      id: 'bk-k2',
      level: 'Celah Metodologi',
      focusArea: 'Konsistensi & Triangulasi Pakar',
      question: 'Pada AHP/SWOT/ISM, siapa saja pakar atau informan kunci yang memberi penilaian dan bagaimana Anda memastikan rasio konsistensi (CR <= 0,10)?',
      probeHint: 'Jelaskan alasan pemilihan responden pakar serta teknik agregasi matriks.',
    },
    {
      id: 'bk-k3',
      level: 'Verifikasi Lapangan',
      focusArea: 'Kelayakan Implementasi Kebijakan',
      question: 'Sejauh mana rekomendasi kebijakan dalam kesimpulan Anda realistis secara anggaran dan kapasitas kelembagaan dinas/kelompok tani di daerah studi?',
      probeHint: 'Hindari saran klise; kaitkan langsung dengan temuan empiris Anda.',
    },
  ],
  agroindustri: [
    {
      id: 'bk-g1',
      level: 'Konsep Dasar',
      focusArea: 'Faktor Konversi & Nilai Tambah',
      question: 'Jelaskan cara menentukan faktor konversi bahan baku ke produk olahan pada metode Hayami serta perbedaan nilai tambah bruto dengan keuntungan.',
      probeHint: 'Sebutkan rasio rendemen riil dan sumbangan input lain di luar bahan baku utama.',
    },
    {
      id: 'bk-g2',
      level: 'Celah Metodologi',
      focusArea: 'Susut Pascapanen & Produk Sampingan',
      question: 'Apakah penelitian Anda memperhitungkan kehilangan bobot/mutu selama penyimpanan serta nilai jual produk sampingan dalam struktur biaya?',
      probeHint: 'Jelaskan asumsi satu siklus batch pengolahan yang dianalisis.',
    },
    {
      id: 'bk-g3',
      level: 'Verifikasi Lapangan',
      focusArea: 'Validasi Kapasitas & Energi',
      question: 'Bagaimana Anda memverifikasi pemakaian bahan bakar, kemasan, dan jam kerja tenaga pengolahan langsung pada unit agroindustri yang diamati?',
      probeHint: 'Rujuk pada observasi proses produksi langsung di lapangan.',
    },
  ],
};

export function getClusterDefenseQuestions(analysisCluster: string): DefenseQuestion[] {
  const lower = analysisCluster.toLowerCase();
  let primary: DefenseQuestion[] = DEFAULT_DEFENSE_QUESTIONS;
  if (lower.includes('usahatani') || lower.includes('keuangan') || lower.includes('akuntansi')) {
    primary = CLUSTER_DEFENSE_BANK.usahatani;
  } else if (lower.includes('produksi') || lower.includes('bioproduction') || lower.includes('agronomi')) {
    primary = CLUSTER_DEFENSE_BANK.produksi;
  } else if (lower.includes('adopsi') || lower.includes('digital') || lower.includes('smart farming')) {
    primary = CLUSTER_DEFENSE_BANK.adopsi;
  } else if (lower.includes('pemasaran') || lower.includes('rantai') || lower.includes('konsumen')) {
    primary = CLUSTER_DEFENSE_BANK.pemasaran;
  } else if (lower.includes('agroindustri') || lower.includes('pascapanen')) {
    primary = CLUSTER_DEFENSE_BANK.agroindustri;
  } else if (
    lower.includes('kebijakan') ||
    lower.includes('lingkungan') ||
    lower.includes('pemberdayaan') ||
    lower.includes('pangan') ||
    lower.includes('risiko')
  ) {
    primary = CLUSTER_DEFENSE_BANK.kebijakan;
  }

  if (primary.length >= 10) return primary;
  const seen = new Set(primary.map((q) => q.question.toLowerCase()));
  const extras = DEFAULT_DEFENSE_QUESTIONS.filter((q) => !seen.has(q.question.toLowerCase()));
  return [...primary, ...extras].slice(0, Math.max(10, primary.length));
}
