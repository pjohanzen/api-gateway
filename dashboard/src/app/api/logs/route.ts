import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { getParentPath } from '@/utils/shared-loader';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const limit = Number(searchParams.get('limit')) || 150;
  const levelFilter = searchParams.get('level') || 'all'; // info, warn, error, all
  const search = searchParams.get('search')?.toLowerCase() || '';

  const logPath = getParentPath('src', 'logs', 'combined.log');
  
  if (!fs.existsSync(logPath)) {
    return NextResponse.json({ logs: [] });
  }

  try {
    const rawContent = fs.readFileSync(logPath, 'utf8');
    const lines = rawContent.split(/\r?\n/).filter(Boolean);

    const parsedLogs = lines.map((line, idx) => {
      // Log line formats:
      // "2026-07-02 22:32:21 [INFO] → GET /health"
      // "2026-07-02 22:32:21 [ERROR] Unhandled error..."
      let timestamp = '';
      let level = 'INFO';
      let message = line;

      const dateRegex = /^(\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2})\s\[(INFO|WARN|ERROR)\]\s(.*)$/i;
      const match = line.match(dateRegex);

      if (match) {
        timestamp = match[1];
        level = match[2].toUpperCase();
        message = match[3];
      }

      return {
        id: idx,
        timestamp: timestamp || new Date().toISOString(),
        level,
        message,
        raw: line
      };
    });

    // Apply filtering
    let filtered = parsedLogs.filter((log) => {
      if (levelFilter !== 'all' && log.level.toLowerCase() !== levelFilter.toLowerCase()) {
        return false;
      }
      if (search && !log.message.toLowerCase().includes(search) && !log.level.toLowerCase().includes(search)) {
        return false;
      }
      return true;
    });

    // Return the last N items (newest first)
    filtered = filtered.reverse().slice(0, limit);

    return NextResponse.json({ logs: filtered });
  } catch (error: any) {
    console.error('Failed to read logs:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
