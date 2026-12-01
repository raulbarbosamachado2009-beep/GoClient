import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { ReceiptData } from './escpos';
import { receiptPdfBytes, receiptPdfName } from './pdf';

/**
 * "PDF" da comanda: baixa o arquivo, sem abrir impressão nem compartilhar.
 * - Navegador (Preview): o download normal do navegador.
 * - Android: grava na pasta escolhida uma única vez (o seletor do Android já abre em
 *   Download). A pasta fica salva; se o Android tirar a permissão, pergunta de novo.
 * - Outros: folha de compartilhar do sistema (não é alvo do app).
 * Devolve o texto de confirmação, ou null se a pessoa cancelou a escolha da pasta.
 */
const DOWNLOADS = 'content://com.android.externalstorage.documents/document/primary%3ADownload';
const folderFile = () => new File(Paths.document, 'kyte-pasta-pdf.json');

function savedFolder(): string | null {
  try {
    const f = folderFile();
    if (!f.exists) return null;
    const v = JSON.parse(f.textSync()) as { uri?: string };
    return typeof v.uri === 'string' ? v.uri : null;
  } catch {
    return null;
  }
}

function rememberFolder(uri: string | null) {
  try {
    const f = folderFile();
    if (!uri) {
      if (f.exists) f.delete();
      return;
    }
    if (!f.exists) f.create();
    void f.write(JSON.stringify({ uri })).catch(() => undefined);
  } catch {
    // Sem salvar a pasta: na próxima vez o Android pergunta de novo.
  }
}

/** Nome curto da pasta para a mensagem ("Download", "Comandas"...). */
const folderName = (uri: string) =>
  decodeURIComponent(uri.split('/').pop() ?? '')
    .split(':')
    .pop() || 'pasta escolhida';

async function writeTo(dir: Directory, name: string, bytes: Uint8Array) {
  const out = dir.createFile(name.replace(/\.pdf$/, ''), 'application/pdf');
  await out.write(bytes);
}

export async function saveReceiptPdf(r: ReceiptData): Promise<string | null> {
  const bytes = receiptPdfBytes(r);
  const name = receiptPdfName(r);

  if (Platform.OS === 'web') {
    // Dentro do Preview (página do claude.ai) o download comum é bloqueado: usa o "downloads"
    // da página, que pede a confirmação da pessoa. Fora dele, o download normal do navegador.
    const host = (globalThis as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
    if (host?.use) {
      const dl = (await host.use('downloads').catch(() => null)) as {
        save: (r: { filename: string; data: Uint8Array }) => Promise<unknown>;
      } | null;
      if (dl) {
        try {
          await dl.save({ filename: name, data: bytes });
          return 'PDF baixado.';
        } catch (e) {
          if ((e as { code?: string })?.code === 'declined') return null;
          throw e;
        }
      }
    }
    const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'PDF baixado.';
  }

  if (Platform.OS === 'android') {
    const known = savedFolder();
    if (known) {
      try {
        await writeTo(new Directory(known), name, bytes);
        return `PDF salvo em ${folderName(known)}.`;
      } catch {
        rememberFolder(null); // permissão perdida: escolhe a pasta de novo
      }
    }
    let dir: Directory;
    try {
      dir = await Directory.pickDirectoryAsync(DOWNLOADS);
    } catch {
      return null; // a pessoa fechou o seletor
    }
    await writeTo(dir, name, bytes);
    rememberFolder(dir.uri);
    return `PDF salvo em ${folderName(dir.uri)}.`;
  }

  const tmp = new File(Paths.cache, name);
  if (tmp.exists) tmp.delete();
  tmp.create();
  await tmp.write(bytes);
  await Sharing.shareAsync(tmp.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  return null;
}
