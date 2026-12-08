import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardSummary } from '@/types/dashboard.types';

interface ConversionFunnelChartProps {
  funnel: DashboardSummary['acquisitionFunnel'];
}

export function ConversionFunnelChart({ funnel }: ConversionFunnelChartProps) {
  const createdOpportunitiesCount =
    funnel.createdOpportunitiesCount ??
    funnel.openOpportunitiesCount + funnel.wonOpportunitiesCount;

  const data = [
    { step: 'Leads totaux', count: funnel.totalLeads },
    { step: 'Qualifiés (SQL)', count: funnel.leadsByStatus.QUALIFIED },
    { step: 'Opportunités créées', count: createdOpportunitiesCount },
    { step: 'Deals gagnés', count: funnel.wonOpportunitiesCount },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Entonnoir Acquisition → Signature</CardTitle>
        <CardDescription>
          Taux global Leads → Deals : {funnel.leadToDealRatePct}% ({funnel.activeCampaignsCount} campagnes actives)
        </CardDescription>
      </CardHeader>
      <CardContent className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 6, right: 24, left: 10, bottom: 6 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ECECEC" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11, fill: '#5C5C5C' }} axisLine={false} tickLine={false} />
            <YAxis
              dataKey="step"
              type="category"
              width={140}
              tick={{ fontSize: 12, fill: '#181818' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip />
            <Bar dataKey="count" fill="#0176D3" radius={[0, 4, 4, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
