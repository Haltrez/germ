import { datasetRows, toCsv, csvResponse } from '../../lib/rtpdata.ts';
export async function GET() { return csvResponse(toCsv(await datasetRows())); }
