'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  RefreshCw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowRight,
  Check,
  Layers,
  Tag,
  PackageCheck,
  Info,
  Sliders,
  Image as ImageIcon,
  Database,
  Star,
} from 'lucide-react';
import { ProductService, ProductAttribute } from '@/services/product.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';

interface ParsedProductRow {
  index: number;
  code: string;
  name: string;
  price: number;
  originalPrice?: number;
  ownerAccount: string;
  categoryGroup?: string;
  description?: string;
  isSelling: boolean;
  isFeatured: boolean;
  sharingScope: 'private' | 'company';
  imageUrls?: string[];
  unlockFeatures?: string[];
  customAttributes?: ProductAttribute[];
  isValid: boolean;
  errorReason?: string;
}

interface ProductImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface SystemFieldDef {
  key: string;
  label: string;
  description: string;
  required?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  defaultKeywords: string[];
}

// 7 trường ánh xạ dạng cột tiêu chuẩn từ file Excel
const MAPPED_SYSTEM_FIELDS: SystemFieldDef[] = [
  {
    key: 'code',
    label: 'Mã sản phẩm',
    description: 'VD: SP001 (Nếu để trống hệ thống sẽ tự sinh theo tên)',
    required: false,
    icon: PackageCheck,
    defaultKeywords: ['ma san pham', 'ma sp', 'sku', 'code', 'masp', 'ma hang'],
  },
  {
    key: 'name',
    label: 'Tên sản phẩm *',
    description: 'Tên hiển thị của sản phẩm (Bắt buộc)',
    required: true,
    icon: Tag,
    defaultKeywords: ['ten san pham', 'ten sp', 'tensp', 'ten hang', 'name', 'ten', 'san pham'],
  },
  {
    key: 'price',
    label: 'Giá đang bán (đ) *',
    description: 'Giá bán thực tế của sản phẩm (Bắt buộc)',
    required: true,
    icon: Sparkles,
    defaultKeywords: ['gia dang ban', 'gia ban', 'don gia', 'price', 'thanh tien', 'giaban', 'gia'],
  },
  {
    key: 'originalPrice',
    label: 'Giá niêm yết (đ)',
    description: 'Giá thị trường hoặc giá trước khi giảm (Tùy chọn)',
    required: false,
    icon: Sparkles,
    defaultKeywords: ['gia niem yet', 'gia goc', 'originalprice', 'giagoc', 'gianiemyet'],
  },
  {
    key: 'categoryGroup',
    label: 'Nhóm sản phẩm',
    description: 'vd: Thiết bị số, Phụ kiện, Giày dép...',
    required: false,
    icon: Layers,
    defaultKeywords: ['nhom san pham', 'danh muc', 'nhom hang', 'loai hang', 'category', 'nhom', 'danhmuc'],
  },
  {
    key: 'description',
    label: 'Mô tả sản phẩm',
    description: 'Chi tiết, chất liệu, tính năng... để AI học (Không gửi kèm thẻ khách)',
    required: false,
    icon: Info,
    defaultKeywords: ['mo ta san pham', 'mo ta', 'thong tin chi tiet', 'description', 'chi tiet', 'mota', 'noi dung mo ta'],
  },
  {
    key: 'customAttributes',
    label: 'Thuộc tính tùy chỉnh',
    description: 'Size, Màu sắc, Chất liệu... (Định dạng Tên:Giá trị hoặc cột thông số)',
    required: false,
    icon: Sliders,
    defaultKeywords: ['thuoc tinh tuy chinh', 'thuoc tinh', 'size', 'mau sac', 'chat lieu', 'thong so', 'custom'],
  },
  {
    key: 'imageUrls',
    label: 'Ảnh sản phẩm',
    description: 'Link URL hình ảnh sản phẩm (Cách nhau dấu phẩy)',
    required: false,
    icon: ImageIcon,
    defaultKeywords: ['anh san pham', 'link anh', 'image', 'hinh anh', 'anh', 'linkanh', 'url anh'],
  },
];

// Helper phân tích dòng CSV hỗ trợ ngoặc kép & dấu phẩy
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((char === ',' || char === ';') && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCSVText(csvText: string): string[][] {
  const clean = csvText.replace(/^\uFEFF/, '').trim();
  if (!clean) return [];
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  return lines.map(parseCSVLine);
}

function getColumnLetter(colIndex: number): string {
  let letter = '';
  let temp = colIndex;
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter;
    temp = Math.floor(temp / 26) - 1;
  }
  return letter;
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function ProductImportModal({
  isOpen,
  onClose,
  onSuccess,
}: ProductImportModalProps): React.ReactElement {
  // Wizard Steps: 1 -> 2 -> 3 -> 4
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Channels thực tế từ hệ thống
  const [channels, setChannels] = useState<ChannelItem[]>([]);

  useEffect(() => {
    if (isOpen) {
      ChannelService.getChannels()
        .then((chs) => setChannels(chs.filter((c) => c.isConnected)))
        .catch(() => {});
    }
  }, [isOpen]);

  // File & Sheet Data State
  const [file, setFile] = useState<File | null>(null);
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [rawSheetData, setRawSheetData] = useState<string[][]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isCollapsedPreview, setIsCollapsedPreview] = useState(false);

  // Step 2: Row range config
  const [headerRowIndex, setHeaderRowIndex] = useState<number>(1);
  const [startRowIndex, setStartRowIndex] = useState<number>(2);
  const [endRowIndex, setEndRowIndex] = useState<number>(100);

  // Step 2: Cấu hình Tài khoản sở hữu (Kênh kết nối)
  const [selectedOwnerAccount, setSelectedOwnerAccount] = useState<string>('Công ty');

  // Step 2: Cấu hình các thuộc tính Boolean (Cố định toàn bộ hoặc theo cột)
  const [isFeaturedMode, setIsFeaturedMode] = useState<'fixed_true' | 'fixed_false' | number>('fixed_false');
  const [isSellingMode, setIsSellingMode] = useState<'fixed_true' | 'fixed_false' | number>('fixed_true');

  // Step 2: Column mapping state
  const [columnMapping, setColumnMapping] = useState<Record<string, number>>({});

  // Step 3: Parsed Rows & Validation
  const [parsedRows, setParsedRows] = useState<ParsedProductRow[]>([]);
  const [mode, setMode] = useState<'skip' | 'update'>('skip');
  const [filterView, setFilterView] = useState<'all' | 'valid' | 'invalid'>('all');

  // Step 4: Execution Progress
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressStep, setProgressStep] = useState<number>(1);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<{ created: number; updated: number; skipped: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset Modal
  const handleReset = () => {
    setCurrentStep(1);
    setFile(null);
    setWorkbook(null);
    setSheetNames([]);
    setSelectedSheet('');
    setRawSheetData([]);
    setIsParsing(false);
    setHeaderRowIndex(1);
    setStartRowIndex(2);
    setEndRowIndex(100);
    setSelectedOwnerAccount('Công ty');
    setIsFeaturedMode('fixed_false');
    setIsSellingMode('fixed_true');
    setColumnMapping({});
    setParsedRows([]);
    setFilterView('all');
    setProgressPercent(0);
    setProgressStep(1);
    setIsCompleted(false);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  // Download Sample Template Files
  const handleDownloadTemplate = async (format: 'xlsx' | 'csv' = 'xlsx') => {
    try {
      if (format === 'csv') {
        const link = document.createElement('a');
        link.href = '/mau_san_pham_20_sp.csv';
        link.download = 'ViChat_Mau_Giay_Dep_20_SP.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success('Đã tải xuống file mẫu CSV (20 sản phẩm giày dép)');
        return;
      }

      const response = await fetch('/mau_san_pham_20_sp.csv');
      const csvText = await response.text();
      const rows = parseCSVText(csvText);
      const ws = XLSX.utils.aoa_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'DanhSachSanPham');
      XLSX.writeFile(wb, 'ViChat_Mau_Giay_Dep_20_SP.xlsx');
      toast.success('Đã tải xuống file mẫu Excel (.xlsx)');
    } catch {
      toast.error('Không thể tải file mẫu. Vui lòng thử lại.');
    }
  };

  // Step 1: Đọc file Excel / CSV
  const handleFileSelect = async (uploadedFile: File) => {
    setFile(uploadedFile);
    setIsParsing(true);

    try {
      const isCSV = uploadedFile.name.toLowerCase().endsWith('.csv');
      let loadedRows: string[][] = [];
      let loadedSheetNames: string[] = ['Sheet1'];

      if (isCSV) {
        const text = await uploadedFile.text();
        loadedRows = parseCSVText(text);
      } else {
        const buffer = await uploadedFile.arrayBuffer();
        const wb = XLSX.read(buffer, { type: 'array' });
        setWorkbook(wb);
        loadedSheetNames = wb.SheetNames;
        const firstSheet = wb.SheetNames[0];
        const ws = wb.Sheets[firstSheet];
        const rawJson: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        loadedRows = rawJson.map((row) => row.map((cell) => String(cell ?? '').trim()));
      }

      setSheetNames(loadedSheetNames);
      setSelectedSheet(loadedSheetNames[0] || 'Sheet1');
      setRawSheetData(loadedRows);

      let bestHeaderIdx = 0;
      for (let i = 0; i < Math.min(loadedRows.length, 10); i++) {
        const filledCells = loadedRows[i].filter((c) => c && c.length > 0).length;
        if (filledCells >= 3) {
          bestHeaderIdx = i;
          break;
        }
      }

      const hRow = bestHeaderIdx + 1;
      setHeaderRowIndex(hRow);
      setStartRowIndex(hRow + 1);
      setEndRowIndex(loadedRows.length);

      autoMapColumns(loadedRows, bestHeaderIdx);
      setCurrentStep(2);
      toast.success(`Đã đọc thành công ${loadedRows.length} dòng từ file ${uploadedFile.name}`);
    } catch (err: any) {
      toast.error(`Lỗi đọc file: ${err?.message || 'File không hợp lệ'}`);
    } finally {
      setIsParsing(false);
    }
  };

  // Đổi sheet Excel
  const handleSheetChange = (newSheetName: string) => {
    if (!workbook) return;
    setSelectedSheet(newSheetName);
    const ws = workbook.Sheets[newSheetName];
    if (!ws) return;
    const rawJson: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    const loadedRows = rawJson.map((row) => row.map((cell) => String(cell ?? '').trim()));
    setRawSheetData(loadedRows);
    setEndRowIndex(loadedRows.length);
    autoMapColumns(loadedRows, headerRowIndex - 1);
  };

  // Tự động khớp cột thông minh
  const autoMapColumns = (data: string[][], headerIdx0: number) => {
    if (!data[headerIdx0]) return;
    const headerRow = data[headerIdx0];
    const normalizedHeaders = headerRow.map(normalizeText);

    // Khớp Nổi bật AI
    const featuredKeywords = ['noi bat', 'ai uu tien', 'isfeatured', 'uu tien ai', 'noibat', 'featured'];
    const foundFeaturedIdx = normalizedHeaders.findIndex((col) =>
      featuredKeywords.some((kw) => col === kw || col.includes(kw) || kw.includes(col)),
    );
    setIsFeaturedMode(foundFeaturedIdx !== -1 ? foundFeaturedIdx : 'fixed_false');

    // Khớp Đang bán
    const sellingKeywords = ['dang ban', 'kinh doanh', 'trang thai', 'isselling', 'dangban', 'status'];
    const foundSellingIdx = normalizedHeaders.findIndex((col) =>
      sellingKeywords.some((kw) => col === kw || col.includes(kw) || kw.includes(col)),
    );
    setIsSellingMode(foundSellingIdx !== -1 ? foundSellingIdx : 'fixed_true');

    const newMapping: Record<string, number> = {};
    MAPPED_SYSTEM_FIELDS.forEach((field) => {
      const normKeywords = field.defaultKeywords.map(normalizeText);
      const foundIdx = normalizedHeaders.findIndex((col) =>
        normKeywords.some((kw) => col === kw || col.includes(kw) || kw.includes(col)),
      );
      newMapping[field.key] = foundIdx;
    });

    setColumnMapping(newMapping);
  };

  // Chọn dòng tiêu đề
  const handleSelectHeaderRow = (row1Based: number) => {
    setHeaderRowIndex(row1Based);
    setStartRowIndex(row1Based + 1);
    autoMapColumns(rawSheetData, row1Based - 1);
    toast.success(`Đã chọn Dòng ${row1Based} làm dòng tiêu đề`);
  };

  // Danh sách cột hiện tại
  const columnHeaders = useMemo(() => {
    const headerIdx0 = Math.max(0, headerRowIndex - 1);
    const row = rawSheetData[headerIdx0] || [];
    const maxCols = Math.max(row.length, ...rawSheetData.slice(0, 10).map((r) => r.length), 1);
    return Array.from({ length: maxCols }, (_, idx) => {
      const colLetter = getColumnLetter(idx);
      const name = row[idx]?.trim();
      return {
        index: idx,
        letter: colLetter,
        name: name ? `${colLetter} (${name})` : `Cột ${colLetter}`,
      };
    });
  }, [rawSheetData, headerRowIndex]);

  // 3 mẫu dữ liệu thực tế cho mỗi cột
  const sampleDataPerColumn = useMemo(() => {
    const samples: Record<number, string[]> = {};
    const sRowIdx0 = Math.max(0, startRowIndex - 1);
    const eRowIdx0 = Math.min(rawSheetData.length, endRowIndex);

    columnHeaders.forEach((col) => {
      const list: string[] = [];
      for (let r = sRowIdx0; r < eRowIdx0 && list.length < 3; r++) {
        const val = rawSheetData[r]?.[col.index];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          list.push(String(val).trim());
        }
      }
      samples[col.index] = list.length > 0 ? list : ['(Trống)'];
    });

    return samples;
  }, [rawSheetData, startRowIndex, endRowIndex, columnHeaders]);

  // Step 2 -> Step 3: Parse dữ liệu
  const handleProceedToPreview = () => {
    const nameColIdx = columnMapping['name'] ?? -1;
    const priceColIdx = columnMapping['price'] ?? -1;

    if (nameColIdx === -1) {
      toast.error('Vui lòng chọn cột tương ứng cho trường [Tên sản phẩm *]');
      return;
    }
    if (priceColIdx === -1) {
      toast.error('Vui lòng chọn cột tương ứng cho trường [Giá đang bán (đ) *]');
      return;
    }

    const sRowIdx0 = Math.max(0, startRowIndex - 1);
    const eRowIdx0 = Math.min(rawSheetData.length, endRowIndex);

    const parsed: ParsedProductRow[] = [];

    const codeColIdx = columnMapping['code'] ?? -1;
    const origPriceColIdx = columnMapping['originalPrice'] ?? -1;
    const catColIdx = columnMapping['categoryGroup'] ?? -1;
    const descColIdx = columnMapping['description'] ?? -1;
    const customAttrColIdx = columnMapping['customAttributes'] ?? -1;
    const imagesColIdx = columnMapping['imageUrls'] ?? -1;

    const parseBoolean = (val: unknown, def = true): boolean => {
      if (val === undefined || val === null || val === '') return def;
      if (typeof val === 'boolean') return val;
      const s = String(val).trim().toLowerCase();
      return s === '1' || s === 'true' || s === 'co' || s === 'có' || s === 'yes';
    };

    for (let r = sRowIdx0; r < eRowIdx0; r++) {
      const row = rawSheetData[r];
      if (!row || row.length === 0 || row.every((c) => !c || c.trim() === '')) {
        continue;
      }

      const rawName = nameColIdx !== -1 ? String(row[nameColIdx] || '').trim() : '';

      let rawCode = codeColIdx !== -1 ? String(row[codeColIdx] || '').trim() : '';
      if (!rawCode && rawName) {
        const slug = rawName
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9]/g, '')
          .toUpperCase()
          .slice(0, 8);
        rawCode = `SP-${slug || 'ITEM'}-${r + 1}`;
      }

      // Tài khoản sở hữu
      const rawOwner = selectedOwnerAccount || 'Công ty';
      const isCompany = rawOwner === 'Công ty' || rawOwner.toLowerCase().includes('dung chung') || rawOwner.toLowerCase().includes('cong ty');
      const sharingScope: 'private' | 'company' = isCompany ? 'company' : 'private';

      // Nổi bật AI (1/0)
      let rawFeatured = false;
      if (isFeaturedMode === 'fixed_true') rawFeatured = true;
      else if (isFeaturedMode === 'fixed_false') rawFeatured = false;
      else if (typeof isFeaturedMode === 'number' && isFeaturedMode !== -1) {
        rawFeatured = parseBoolean(row[isFeaturedMode], false);
      }

      // Đang bán (1/0)
      let rawSelling = true;
      if (isSellingMode === 'fixed_true') rawSelling = true;
      else if (isSellingMode === 'fixed_false') rawSelling = false;
      else if (typeof isSellingMode === 'number' && isSellingMode !== -1) {
        rawSelling = parseBoolean(row[isSellingMode], true);
      }

      const priceStr = priceColIdx !== -1 ? String(row[priceColIdx] || '').replace(/[^\d.-]/g, '') : '0';
      const rawPrice = Number(priceStr) || 0;

      const origPriceStr = origPriceColIdx !== -1 ? String(row[origPriceColIdx] || '').replace(/[^\d.-]/g, '') : '0';
      const rawOrigPrice = Number(origPriceStr) || 0;

      const rawCat = catColIdx !== -1 ? String(row[catColIdx] || '').trim() : undefined;
      const rawDesc = descColIdx !== -1 ? String(row[descColIdx] || '').trim() : undefined;

      // Link ảnh
      let imageUrls: string[] = [];
      if (imagesColIdx !== -1 && row[imagesColIdx]) {
        imageUrls = String(row[imagesColIdx])
          .split(/[\n,;]+/)
          .map((u) => u.trim())
          .filter((u) => u.startsWith('http://') || u.startsWith('https://'));
      }

      // Thuộc tính tùy chỉnh
      const customAttributes: ProductAttribute[] = [];
      if (customAttrColIdx !== -1 && row[customAttrColIdx]) {
        const rawAttrStr = String(row[customAttrColIdx]);
        const pairs = rawAttrStr.split(/[\n,;]+/);
        for (const pair of pairs) {
          const [k, v] = pair.split(/[:=]/);
          if (k && v) {
            customAttributes.push({ name: k.trim(), value: v.trim() });
          } else if (pair.trim()) {
            customAttributes.push({ name: 'Thông số', value: pair.trim() });
          }
        }
      }

      // Validation
      let isValid = true;
      let errorReason = '';

      if (!rawName) {
        isValid = false;
        errorReason = 'Thiếu tên sản phẩm';
      } else if (!rawCode) {
        isValid = false;
        errorReason = 'Thiếu mã sản phẩm';
      } else if (rawPrice < 0) {
        isValid = false;
        errorReason = 'Giá bán không được âm';
      }

      parsed.push({
        index: r + 1,
        code: rawCode,
        name: rawName,
        price: rawPrice,
        originalPrice: rawOrigPrice,
        ownerAccount: rawOwner,
        categoryGroup: rawCat || undefined,
        description: rawDesc || undefined,
        isSelling: rawSelling,
        isFeatured: rawFeatured,
        sharingScope,
        imageUrls,
        customAttributes,
        isValid,
        errorReason: errorReason || undefined,
      });
    }

    setParsedRows(parsed);
    setCurrentStep(3);
    toast.success(`Đã chuẩn bị ${parsed.length} dòng dữ liệu sẵn sàng xem trước!`);
  };

  const validRows = useMemo(() => parsedRows.filter((r) => r.isValid), [parsedRows]);
  const invalidRows = useMemo(() => parsedRows.filter((r) => !r.isValid), [parsedRows]);
  const displayedRows = useMemo(() => {
    if (filterView === 'valid') return validRows;
    if (filterView === 'invalid') return invalidRows;
    return parsedRows;
  }, [filterView, validRows, invalidRows, parsedRows]);

  // Step 3 -> Step 4: Thực hiện Nhập
  const handleExecuteImport = async () => {
    if (validRows.length === 0) {
      toast.error('Không có sản phẩm nào hợp lệ để nhập vào hệ thống.');
      return;
    }

    setCurrentStep(4);
    setProgressPercent(15);
    setProgressStep(1);
    setIsCompleted(false);

    try {
      await new Promise((r) => setTimeout(r, 600));
      setProgressPercent(35);
      setProgressStep(2);

      await new Promise((r) => setTimeout(r, 700));
      setProgressPercent(65);
      setProgressStep(3);

      const payload = {
        items: validRows.map((r) => ({
          code: r.code,
          name: r.name,
          price: r.price,
          originalPrice: r.originalPrice,
          ownerAccount: r.ownerAccount,
          categoryGroup: r.categoryGroup,
          description: r.description,
          isSelling: r.isSelling,
          isFeatured: r.isFeatured,
          sharingScope: r.sharingScope,
          imageUrls: r.imageUrls,
          unlockFeatures: r.unlockFeatures,
          customAttributes: r.customAttributes,
        })),
        mode,
      };

      const result = await ProductService.importProducts(payload);

      setProgressPercent(90);
      setProgressStep(4);
      await new Promise((r) => setTimeout(r, 600));

      setProgressPercent(100);
      setIsCompleted(true);
      setImportResult({
        created: result.created,
        updated: result.updated,
        skipped: result.skipped,
      });

      toast.success(`Nhập thành công ${result.created + result.updated} sản phẩm!`, { duration: 4000 });
      onSuccess();
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra khi nhập sản phẩm');
      setCurrentStep(3);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        showCloseButton={false}
        className="!max-w-5xl sm:!max-w-5xl w-[96vw] md:w-[980px] max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden bg-card border border-border rounded-2xl sm:rounded-3xl shadow-2xl"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-muted/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0 shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-base font-bold text-foreground">
                  Nhập Sản Phẩm từ Excel / CSV
                </DialogTitle>
                <Badge variant="outline" className="text-[11px] font-semibold bg-primary/10 text-primary border-primary/30 px-2 py-0.5 rounded-lg">
                  Linh Hoạt Vị Trí Cột & Dòng
                </Badge>
              </div>
              <span className="text-xs text-muted-foreground block mt-0.5">
                Hỗ trợ cả file có tiêu đề ở dòng bất kỳ (Dòng 1, 2, 3, 4...) và cột gộp
              </span>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
            title="Đóng"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Stepper Navigation Bar */}
        <div className="px-6 py-3 border-b border-border bg-background/50 flex items-center justify-between overflow-x-auto text-xs">
          <div className="flex items-center gap-2 sm:gap-4 min-w-max mx-auto">
            <div className={`flex items-center gap-2 font-bold ${currentStep >= 1 ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${currentStep >= 1 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>
                1
              </div>
              <span>1. Chọn file Excel</span>
            </div>

            <div className="w-6 sm:w-10 h-0.5 bg-border shrink-0" />

            <div className={`flex items-center gap-2 font-bold ${currentStep >= 2 ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${currentStep >= 2 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>
                2
              </div>
              <span>2. Chọn Vị trí & Cấu hình Cột</span>
            </div>

            <div className="w-6 sm:w-10 h-0.5 bg-border shrink-0" />

            <div className={`flex items-center gap-2 font-bold ${currentStep >= 3 ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${currentStep >= 3 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>
                3
              </div>
              <span>3. Xem trước & Nhập</span>
            </div>

            <div className="w-6 sm:w-10 h-0.5 bg-border shrink-0" />

            <div className={`flex items-center gap-2 font-bold ${currentStep >= 4 ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${currentStep >= 4 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>
                4
              </div>
              <span>4. Kết quả</span>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* ===================== STEP 1: CHỌN FILE ===================== */}
          {currentStep === 1 && (
            <div className="space-y-6 max-w-2xl mx-auto py-2">
              <div className="flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadTemplate('csv')}
                  className="text-xs font-semibold gap-1.5 h-8 rounded-xl border-border hover:bg-muted text-foreground cursor-pointer shadow-2xs"
                  title="Tải file mẫu CSV có sẵn 20 sản phẩm giày dép"
                >
                  <Download className="w-3.5 h-3.5 text-primary" />
                  <span>Tải mẫu CSV (20 SP Giày Dép)</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadTemplate('xlsx')}
                  className="text-xs font-semibold gap-1.5 h-8 rounded-xl border-border hover:bg-muted text-foreground cursor-pointer shadow-2xs"
                  title="Tải file mẫu Excel (.xlsx) có sẵn 20 sản phẩm giày dép"
                >
                  <Download className="w-3.5 h-3.5 text-primary" />
                  <span>Tải file Excel (.xlsx)</span>
                </Button>
              </div>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFileSelect(f);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-primary/40 hover:border-primary bg-primary/5 hover:bg-primary/10 transition-all rounded-3xl p-10 text-center cursor-pointer space-y-4 group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                />
                <div className="w-16 h-16 rounded-2xl bg-primary/15 text-primary flex items-center justify-center mx-auto group-hover:scale-105 transition-transform shadow-xs">
                  <Upload className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-foreground">
                    Kéo thả hoặc click để chọn file Excel
                  </p>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Hỗ trợ định dạng <strong className="text-foreground">.xlsx</strong> hoặc <strong className="text-foreground">.xls, .csv</strong>. File báo cáo tổng hợp, tồn kho, xuất nhập đều đọc được.
                  </p>
                </div>

                <div>
                  <Button
                    type="button"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-10 px-6 rounded-xl shadow-md gap-2 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Chọn file từ máy tính</span>
                  </Button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 flex items-start gap-3 text-xs text-foreground">
                <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold text-foreground mb-0.5">
                    Hỗ trợ file có dòng tiêu đề phức tạp & ô gộp!
                  </strong>
                  <span className="text-muted-foreground">
                    Dù file Excel có các dòng tiêu đề tổng hợp ở đầu (Dòng 1, Dòng 2...), bạn vẫn có thể trực tiếp chỉ định dòng chứa tên cột (VD: Dòng 3 hoặc Dòng 4) và dòng bắt đầu dữ liệu (VD: Dòng 5) ở bước tiếp theo.
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ===================== STEP 2: CHỌN VỊ TRÍ & CẤU HÌNH CỘT ===================== */}
          {currentStep === 2 && (
            <div className="space-y-5">
              {/* File Info Bar */}
              <div className="p-3.5 rounded-2xl bg-muted/30 border border-border flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-bold">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-foreground block truncate max-w-xs sm:max-w-md">
                      {file?.name}
                    </span>
                    <span className="text-[11px] text-muted-foreground block">
                      Trang tính: <strong className="text-foreground">{selectedSheet}</strong> · Tổng: <strong className="text-foreground">{rawSheetData.length}</strong> dòng
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {sheetNames.length > 1 && (
                    <select
                      value={selectedSheet}
                      onChange={(e) => handleSheetChange(e.target.value)}
                      className="h-8 text-xs font-semibold px-2.5 rounded-xl border border-border bg-background text-foreground"
                    >
                      {sheetNames.map((s) => (
                        <option key={s} value={s}>
                          Sheet: {s}
                        </option>
                      ))}
                    </select>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCollapsedPreview(!isCollapsedPreview)}
                    className="h-8 text-xs font-semibold gap-1 rounded-xl"
                  >
                    {isCollapsedPreview ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                    <span>{isCollapsedPreview ? 'Xem bảng xem trước' : 'Thu gọn bảng xem trước'}</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep(1)}
                    className="h-8 text-xs font-semibold gap-1 rounded-xl"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Chọn file khác</span>
                  </Button>
                </div>
              </div>

              {/* Vị trí Dòng Tiêu đề & Dòng Bắt đầu Dữ liệu */}
              <div className="p-4 rounded-2xl bg-muted/20 border border-border space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      Vị trí Dòng Tiêu đề & Dòng Bắt đầu Dữ liệu:
                    </span>
                    <span className="text-[11px] text-muted-foreground block">
                      Tùy chỉnh nếu file của bạn có dòng tiêu đề nằm ở vị trí đặc biệt (Dòng 3, 4,...)
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-muted-foreground">Dòng tiêu đề:</span>
                      <input
                        type="number"
                        min={1}
                        max={rawSheetData.length}
                        value={headerRowIndex}
                        onChange={(e) => handleSelectHeaderRow(Math.max(1, Number(e.target.value)))}
                        className="w-16 h-8 px-2 text-center font-bold rounded-xl border border-primary/50 bg-background text-primary"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-muted-foreground">Từ dòng:</span>
                      <input
                        type="number"
                        min={1}
                        max={endRowIndex}
                        value={startRowIndex}
                        onChange={(e) => setStartRowIndex(Math.max(1, Number(e.target.value)))}
                        className="w-16 h-8 px-2 text-center font-semibold rounded-xl border border-border bg-background text-foreground"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-muted-foreground">Đến dòng:</span>
                      <input
                        type="number"
                        min={startRowIndex}
                        max={rawSheetData.length}
                        value={endRowIndex}
                        onChange={(e) => setEndRowIndex(Math.min(rawSheetData.length, Number(e.target.value)))}
                        className="w-20 h-8 px-2 text-center font-semibold rounded-xl border border-border bg-background text-foreground"
                      />
                    </div>
                  </div>
                </div>

                {!isCollapsedPreview && (
                  <div className="border border-border rounded-xl overflow-hidden overflow-x-auto max-h-52">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40 hover:bg-muted/40 text-[11px] font-bold border-b border-border">
                          <TableHead className="w-20 text-center">Dòng</TableHead>
                          {columnHeaders.slice(0, 10).map((col) => (
                            <TableHead key={col.index} className="min-w-[120px] font-mono">
                              Cột {col.letter}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rawSheetData.slice(0, 7).map((row, rIdx) => {
                          const rowNumber = rIdx + 1;
                          const isHeader = rowNumber === headerRowIndex;
                          const isData = rowNumber >= startRowIndex && rowNumber <= endRowIndex;

                          return (
                            <TableRow
                              key={rIdx}
                              onClick={() => handleSelectHeaderRow(rowNumber)}
                              className={`text-xs border-b border-border/50 cursor-pointer transition-colors ${
                                isHeader
                                  ? 'bg-primary/15 hover:bg-primary/20 font-bold'
                                  : isData
                                  ? 'hover:bg-muted/30'
                                  : 'opacity-60 hover:opacity-100'
                              }`}
                              title="Click vào dòng này để chọn làm dòng tiêu đề"
                            >
                              <TableCell className="text-center py-2">
                                {isHeader ? (
                                  <Badge className="bg-primary hover:bg-primary text-primary-foreground text-[10px] px-1.5 py-0 font-bold">
                                    {rowNumber} TIÊU ĐỀ
                                  </Badge>
                                ) : (
                                  <span className="font-mono text-muted-foreground">{rowNumber}</span>
                                )}
                              </TableCell>

                              {columnHeaders.slice(0, 10).map((col) => (
                                <TableCell key={col.index} className="py-2 truncate max-w-[150px]">
                                  {row[col.index] || '—'}
                                </TableCell>
                              ))}
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              {/* Field Mapping */}
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-1 border-b border-border text-xs font-bold text-muted-foreground uppercase">
                  <span>Thuộc tính trong hệ thống</span>
                  <span>Cột tương ứng trong file Excel / Giá trị áp dụng</span>
                </div>

                <div className="space-y-3">
                  {/* 1. Tài khoản sở hữu * */}
                  <div className="p-3.5 rounded-2xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-start gap-3 sm:max-w-xs">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                        <Database className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-foreground">Tài khoản sở hữu *</span>
                          <Badge className="text-[10px] bg-primary/15 text-primary border-primary/30 px-1.5 py-0">
                            Tài khoản kết nối
                          </Badge>
                        </div>
                        <span className="text-[11px] text-muted-foreground block mt-0.5">
                          Chọn tài khoản/kênh kết nối sở hữu các sản phẩm nhập này
                        </span>
                      </div>
                    </div>

                    <div className="sm:w-80">
                      <select
                        value={selectedOwnerAccount}
                        onChange={(e) => setSelectedOwnerAccount(e.target.value)}
                        className="w-full h-9 px-3 text-xs font-medium rounded-xl border border-primary/50 bg-background text-foreground ring-1 ring-primary/20 cursor-pointer"
                      >
                        <option value="Công ty">🏢 Dùng chung</option>
                        {channels.map((ch) => (
                          <option key={ch.id} value={ch.name}>
                            {ch.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* 2-3 & 6-10: Các trường mapping cột tiêu chuẩn */}
                  {MAPPED_SYSTEM_FIELDS.map((field) => {
                    const selectedColIdx = columnMapping[field.key] ?? -1;
                    const samples = selectedColIdx !== -1 ? sampleDataPerColumn[selectedColIdx] : [];

                    // Chèn Nổi bật & Đang bán vào vị trí 4 & 5
                    const showBooleansBefore = field.key === 'price';

                    return (
                      <React.Fragment key={field.key}>
                        {showBooleansBefore && (
                          <>
                            {/* 4. Nổi bật (AI ưu tiên) */}
                            <div className="p-3.5 rounded-2xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                              <div className="flex items-start gap-3 sm:max-w-xs">
                                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                                  <Star className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-foreground">Nổi bật (AI ưu tiên)</span>
                                  </div>
                                  <span className="text-[11px] text-muted-foreground block mt-0.5">
                                    Ưu tiên sản phẩm khi AI tư vấn khách hàng
                                  </span>
                                </div>
                              </div>

                              <div className="sm:w-80 space-y-1.5">
                                <select
                                  value={typeof isFeaturedMode === 'number' ? `col_${isFeaturedMode}` : isFeaturedMode}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v === 'fixed_true' || v === 'fixed_false') {
                                      setIsFeaturedMode(v);
                                    } else if (v.startsWith('col_')) {
                                      setIsFeaturedMode(Number(v.replace('col_', '')));
                                    }
                                  }}
                                  className="w-full h-9 px-3 text-xs font-medium rounded-xl border border-primary/50 bg-background text-foreground ring-1 ring-primary/20 cursor-pointer"
                                >
                                  <optgroup label="⚡ Áp dụng cố định cho toàn bộ SP">
                                    <option value="fixed_true">⭐ BẬT nổi bật (Cho tất cả sản phẩm)</option>
                                    <option value="fixed_false">⚪ TẮT nổi bật (Cho tất cả sản phẩm)</option>
                                  </optgroup>
                                  <optgroup label="📄 Lấy dữ liệu từ Cột Excel">
                                    {columnHeaders.map((col) => (
                                      <option key={col.index} value={`col_${col.index}`}>
                                        {col.name}
                                      </option>
                                    ))}
                                  </optgroup>
                                </select>

                                {typeof isFeaturedMode === 'number' && sampleDataPerColumn[isFeaturedMode] && (
                                  <div className="flex items-center gap-1 overflow-x-auto text-[10px] text-muted-foreground pt-0.5">
                                    <span className="shrink-0 font-medium">Mẫu:</span>
                                    {sampleDataPerColumn[isFeaturedMode].map((s, idx) => (
                                      <span
                                        key={idx}
                                        className="px-1.5 py-0.5 rounded bg-muted/60 border border-border truncate max-w-[90px]"
                                        title={s}
                                      >
                                        {s}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* 5. Đang bán (kinh doanh) */}
                            <div className="p-3.5 rounded-2xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                              <div className="flex items-start gap-3 sm:max-w-xs">
                                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                                  <CheckCircle2 className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-foreground">Đang bán (kinh doanh)</span>
                                    <Badge className="text-[10px] bg-primary/15 text-primary border-primary/30 px-1.5 py-0">
                                      Mặc định: Đang bán
                                    </Badge>
                                  </div>
                                  <span className="text-[11px] text-muted-foreground block mt-0.5">
                                    Trạng thái kinh doanh của sản phẩm
                                  </span>
                                </div>
                              </div>

                              <div className="sm:w-80 space-y-1.5">
                                <select
                                  value={typeof isSellingMode === 'number' ? `col_${isSellingMode}` : isSellingMode}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v === 'fixed_true' || v === 'fixed_false') {
                                      setIsSellingMode(v);
                                    } else if (v.startsWith('col_')) {
                                      setIsSellingMode(Number(v.replace('col_', '')));
                                    }
                                  }}
                                  className="w-full h-9 px-3 text-xs font-medium rounded-xl border border-primary/50 bg-background text-foreground ring-1 ring-primary/20 cursor-pointer"
                                >
                                  <optgroup label="⚡ Áp dụng cố định cho toàn bộ SP">
                                    <option value="fixed_true">✅ ĐANG BÁN (Bật cho tất cả sản phẩm)</option>
                                    <option value="fixed_false">⛔ NGỪNG BÁN (Tắt cho tất cả sản phẩm)</option>
                                  </optgroup>
                                  <optgroup label="📄 Lấy dữ liệu từ Cột Excel">
                                    {columnHeaders.map((col) => (
                                      <option key={col.index} value={`col_${col.index}`}>
                                        {col.name}
                                      </option>
                                    ))}
                                  </optgroup>
                                </select>

                                {typeof isSellingMode === 'number' && sampleDataPerColumn[isSellingMode] && (
                                  <div className="flex items-center gap-1 overflow-x-auto text-[10px] text-muted-foreground pt-0.5">
                                    <span className="shrink-0 font-medium">Mẫu:</span>
                                    {sampleDataPerColumn[isSellingMode].map((s, idx) => (
                                      <span
                                        key={idx}
                                        className="px-1.5 py-0.5 rounded bg-muted/60 border border-border truncate max-w-[90px]"
                                        title={s}
                                      >
                                        {s}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </>
                        )}

                        {/* Card cho trường field này */}
                        <div className="p-3.5 rounded-2xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                          <div className="flex items-start gap-3 sm:max-w-xs">
                            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                              <field.icon className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-foreground">{field.label}</span>
                                {field.required && (
                                  <Badge className="text-[10px] bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 px-1.5 py-0">
                                    Bắt buộc
                                  </Badge>
                                )}
                              </div>
                              <span className="text-[11px] text-muted-foreground block mt-0.5">
                                {field.description}
                              </span>
                            </div>
                          </div>

                          <div className="sm:w-80 space-y-1.5">
                            <select
                              value={selectedColIdx}
                              onChange={(e) => {
                                const newCol = Number(e.target.value);
                                setColumnMapping((prev) => ({ ...prev, [field.key]: newCol }));
                              }}
                              className={`w-full h-9 px-3 text-xs font-medium rounded-xl border bg-background text-foreground transition-all cursor-pointer ${
                                selectedColIdx !== -1
                                  ? 'border-primary/50 ring-1 ring-primary/20 font-semibold'
                                  : 'border-border text-muted-foreground'
                              }`}
                            >
                              <option value={-1}>
                                {field.key === 'code' ? '— Bỏ qua (Tự sinh mã theo tên) —' : '— Bỏ qua thuộc tính này —'}
                              </option>
                              {columnHeaders.map((col) => (
                                <option key={col.index} value={col.index}>
                                  {col.name}
                                </option>
                              ))}
                            </select>

                            {selectedColIdx !== -1 && samples.length > 0 && (
                              <div className="flex items-center gap-1 overflow-x-auto text-[10px] text-muted-foreground pt-0.5">
                                <span className="shrink-0 font-medium">Mẫu:</span>
                                {samples.map((s, idx) => (
                                  <span
                                    key={idx}
                                    className="px-1.5 py-0.5 rounded bg-muted/60 border border-border truncate max-w-[90px]"
                                    title={s}
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ===================== STEP 3: XEM TRƯỚC & NHẬP ===================== */}
          {currentStep === 3 && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                  <div>
                    <strong className="text-xs font-bold text-foreground block">
                      Đã cấu hình ghép cột xong!
                    </strong>
                    <span className="text-[11px] text-muted-foreground block">
                      Đọc từ dòng <strong className="text-foreground">{startRowIndex}</strong> đến dòng <strong className="text-foreground">{endRowIndex}</strong> (tự động bỏ qua các dòng trống).
                    </span>
                  </div>
                </div>

                <Badge className="bg-primary text-primary-foreground font-bold text-xs px-3 py-1 rounded-xl">
                  Dòng {startRowIndex} → {endRowIndex} (~{parsedRows.length} SP)
                </Badge>
              </div>

              {/* Conflict Mode */}
              <div className="p-3.5 rounded-2xl bg-muted/20 border border-border space-y-2">
                <span className="text-xs font-bold text-foreground block">
                  Cơ chế khi trùng mã sản phẩm (SKU/Code):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      mode === 'skip'
                        ? 'bg-primary/10 border-primary/50 text-foreground font-medium ring-1 ring-primary/30'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="conflictMode"
                      checked={mode === 'skip'}
                      onChange={() => setMode('skip')}
                      className="mt-0.5 text-primary"
                    />
                    <div>
                      <strong className="block text-foreground">Bỏ qua sản phẩm đã tồn tại</strong>
                      <span className="text-[10px] text-muted-foreground block">
                        Giữ nguyên thông tin cũ, chỉ thêm các sản phẩm mới
                      </span>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      mode === 'update'
                        ? 'bg-primary/10 border-primary/50 text-foreground font-medium ring-1 ring-primary/30'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="conflictMode"
                      checked={mode === 'update'}
                      onChange={() => setMode('update')}
                      className="mt-0.5 text-primary"
                    />
                    <div>
                      <strong className="block text-foreground">Ghi đè & cập nhật thông tin cũ</strong>
                      <span className="text-[10px] text-muted-foreground block">
                        Cập nhật lại giá bán, tên, link ảnh theo dữ liệu trong file
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/60 border border-border">
                  <button
                    type="button"
                    onClick={() => setFilterView('all')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filterView === 'all'
                        ? 'bg-background text-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Tất cả ({parsedRows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterView('valid')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filterView === 'valid'
                        ? 'bg-background text-primary font-bold shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Hợp lệ ({validRows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterView('invalid')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filterView === 'invalid'
                        ? 'bg-background text-red-600 dark:text-red-400 shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Lỗi ({invalidRows.length})
                  </button>
                </div>

                <div className="text-xs text-muted-foreground">
                  Sẵn sàng nhập <strong className="text-primary font-bold">{validRows.length}</strong> / {parsedRows.length} dòng
                </div>
              </div>

              {/* Table Preview */}
              <div className="border border-border rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border text-[11px] font-bold uppercase">
                      <TableHead className="w-14 text-center">Dòng</TableHead>
                      <TableHead className="w-24">Trạng thái</TableHead>
                      <TableHead className="w-28">Mã SP</TableHead>
                      <TableHead>Tên sản phẩm</TableHead>
                      <TableHead className="w-28">Giá đang bán</TableHead>
                      <TableHead className="w-28">Nhóm SP</TableHead>
                      <TableHead className="w-32">Tài khoản</TableHead>
                      <TableHead className="w-16 text-center">Ảnh</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayedRows.length > 0 ? (
                      displayedRows.map((r) => (
                        <TableRow
                          key={r.index}
                          className={`text-xs border-b border-border/60 ${
                            !r.isValid ? 'bg-destructive/5' : ''
                          }`}
                        >
                          <TableCell className="font-mono text-muted-foreground text-center py-2.5">
                            #{r.index}
                          </TableCell>
                          <TableCell className="py-2.5">
                            {r.isValid ? (
                              <Badge variant="outline" className="text-[10px] py-0 px-1 border-primary/30 text-primary bg-primary/10 gap-1 font-semibold">
                                <CheckCircle2 className="w-3 h-3 text-primary" />
                                Hợp lệ
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[10px] py-0 px-1 gap-1">
                                <AlertCircle className="w-3 h-3" />
                                {r.errorReason}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="font-mono font-bold text-primary py-2.5">
                            {r.code || '—'}
                          </TableCell>
                          <TableCell className="font-medium text-foreground py-2.5 max-w-xs">
                            <div className="truncate">{r.name || '—'}</div>
                            {r.description && (
                              <div className="text-[10px] text-muted-foreground line-clamp-1 truncate font-normal italic" title={r.description}>
                                📝 {r.description}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="font-mono font-semibold py-2.5">
                            {r.price.toLocaleString('vi-VN')}đ
                          </TableCell>
                          <TableCell className="text-muted-foreground py-2.5">
                            {r.categoryGroup ? (
                              <Badge variant="secondary" className="text-[10px] py-0 font-medium">
                                {r.categoryGroup}
                              </Badge>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground py-2.5 font-medium">
                            {r.ownerAccount === 'Công ty' ? (
                              <span className="text-foreground">🏢 Dùng chung</span>
                            ) : (
                              <span className="text-primary font-semibold">📱 {r.ownerAccount}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center py-2.5">
                            {r.imageUrls && r.imageUrls.length > 0 ? (
                              <span className="text-primary font-semibold">{r.imageUrls.length} ảnh</span>
                            ) : (
                              <span className="text-muted-foreground">0</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} className="py-8 text-center text-xs text-muted-foreground">
                          Không có dòng nào trong bộ lọc này.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {/* ===================== STEP 4: TIẾN ĐỘ & KẾT QUẢ ===================== */}
          {currentStep === 4 && (
            <div className="space-y-6 max-w-lg mx-auto py-6 text-center">
              <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    className="text-muted/30 stroke-current"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    className="text-primary stroke-current transition-all duration-500 ease-out"
                    strokeWidth="8"
                    strokeDasharray="251.2"
                    strokeDashoffset={251.2 - (251.2 * progressPercent) / 100}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black text-foreground">{progressPercent}%</span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    {isCompleted ? 'HOÀN TẤT' : 'TIẾN ĐỘ'}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground flex items-center justify-center gap-2">
                  {isCompleted ? (
                    <>
                      <Sparkles className="w-5 h-5 text-primary" />
                      <span>Đã nhập dữ liệu thành công!</span>
                    </>
                  ) : (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      <span>Đang tiến hành nhập dữ liệu vào kho...</span>
                    </>
                  )}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {isCompleted
                    ? `Hoàn tất xử lý ${validRows.length} sản phẩm và đồng bộ AI Semantic Search.`
                    : `Đang xử lý từ dòng ${startRowIndex} → ${endRowIndex} (~${validRows.length} sản phẩm)...`}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-muted/30 border border-border text-left space-y-2.5 text-xs">
                <div className={`flex items-center gap-2.5 ${progressStep >= 1 ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center ${progressStep >= 1 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    {progressStep >= 1 ? <Check className="w-2.5 h-2.5" /> : null}
                  </div>
                  <span>Đọc & kiểm tra cấu trúc bảng tính Excel</span>
                </div>

                <div className={`flex items-center gap-2.5 ${progressStep >= 2 ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center ${progressStep >= 2 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    {progressStep >= 2 ? <Check className="w-2.5 h-2.5" /> : null}
                  </div>
                  <span>Kiểm tra SKU & Tên sản phẩm trùng lặp ({mode === 'skip' ? 'Bỏ qua trùng' : 'Ghi đè'})</span>
                </div>

                <div className={`flex items-center gap-2.5 ${progressStep >= 3 ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center ${progressStep >= 3 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    {progressStep >= 3 ? <Check className="w-2.5 h-2.5" /> : null}
                  </div>
                  <span>Gán nhóm sản phẩm, tài khoản & đồng bộ AI vector</span>
                </div>

                <div className={`flex items-center gap-2.5 ${progressStep >= 4 ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center ${progressStep >= 4 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    {progressStep >= 4 ? <Check className="w-2.5 h-2.5" /> : null}
                  </div>
                  <span>Lưu vào hệ thống và hoàn tất</span>
                </div>
              </div>

              {isCompleted && importResult && (
                <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-primary/10 border border-primary/20 text-center">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Tạo mới</span>
                    <span className="text-lg font-bold text-primary">{importResult.created}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Cập nhật</span>
                    <span className="text-lg font-bold text-blue-600">{importResult.updated}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Bỏ qua</span>
                    <span className="text-lg font-bold text-muted-foreground">{importResult.skipped}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border bg-muted/20 flex items-center justify-between gap-4">
          {currentStep === 1 && (
            <>
              <div />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClose}
                className="h-9 px-5 text-xs font-semibold rounded-xl"
              >
                Đóng
              </Button>
            </>
          )}

          {currentStep === 2 && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(1)}
                className="h-9 px-4 text-xs font-semibold rounded-xl gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại</span>
              </Button>

              <Button
                type="button"
                onClick={handleProceedToPreview}
                className="h-9 px-5 text-xs font-bold gap-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/20 cursor-pointer"
              >
                <span>Tiếp tục: Xem trước</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </>
          )}

          {currentStep === 3 && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(2)}
                className="h-9 px-4 text-xs font-semibold rounded-xl gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Sửa cấu hình mapping</span>
              </Button>

              <Button
                type="button"
                onClick={handleExecuteImport}
                disabled={validRows.length === 0}
                className="h-9 px-5 text-xs font-bold gap-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/20 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>Xác nhận Nhập dữ liệu ({validRows.length} SP)</span>
              </Button>
            </>
          )}

          {currentStep === 4 && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClose}
                className="h-9 px-4 text-xs font-semibold rounded-xl text-muted-foreground"
              >
                Thu nhỏ xuống góc
              </Button>

              {isCompleted ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleReset}
                    className="h-9 px-4 text-xs font-semibold rounded-xl"
                  >
                    Nhập tiếp file khác
                  </Button>
                  <Button
                    type="button"
                    onClick={handleClose}
                    className="h-9 px-5 text-xs font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/20 cursor-pointer"
                  >
                    Xem danh sách sản phẩm
                  </Button>
                </div>
              ) : (
                <Button
                  disabled
                  className="h-9 px-5 text-xs font-semibold rounded-xl bg-primary/60 text-primary-foreground gap-2"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang xử lý ({progressPercent}%)...</span>
                </Button>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
