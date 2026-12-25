import { useMemo } from 'react';
import { Client, ClientStatus } from '../../../types';
import { ClientWithSummary } from './useClients';
import { getCurrentMonthKey } from '../utils/clientLedger';

export const useClientsPageViews = (
    clients: Client[],
    allClientData: ClientWithSummary[],
    filteredClientData: ClientWithSummary[],
    monthFilter: string,
) => {
    const clientsWithDues = useMemo(() => {
        return allClientData
            .flatMap(client => {
                const matchingProjects = client.projects.filter(
                    project => !monthFilter || project.date?.slice(0, 7) === monthFilter,
                );
                const totalProjectValue = matchingProjects.reduce(
                    (sum, project) => sum + (Number(project.totalCost) || 0),
                    0,
                );
                const balanceDue = matchingProjects.reduce(
                    (sum, project) => sum + (Number(project.totalCost) || 0) - (Number(project.amountPaid) || 0),
                    0,
                );
                if (balanceDue <= 0) return [];

                const mostRecentProject =
                    [...matchingProjects].sort((left, right) =>
                        (right.date || '').localeCompare(left.date || ''),
                    )[0] || null;

                return [
                    {
                        ...client,
                        projects: matchingProjects,
                        totalProjectValue,
                        balanceDue,
                        mostRecentProject,
                        PackageTerbaru: mostRecentProject?.packageName || 'Belum ada Acara Pernikahan',
                        overallPaymentStatus: mostRecentProject?.paymentStatus || null,
                    },
                ];
            })
            .sort((a, b) => b.balanceDue - a.balanceDue);
    }, [allClientData, monthFilter]);

    const currentMonthEvents = useMemo(() => {
        const currentMonthKey = getCurrentMonthKey();
        return filteredClientData
            .flatMap(client =>
                client.projects
                    .filter(project => project.date?.slice(0, 7) === currentMonthKey)
                    .map(project => ({
                        ...client,
                        projects: [project],
                        totalProjectValue: Number(project.totalCost) || 0,
                        balanceDue: Math.max(
                            0,
                            (Number(project.totalCost) || 0) - (Number(project.amountPaid) || 0),
                        ),
                        PackageTerbaru: project.packageName || 'Belum memilih package',
                        overallPaymentStatus: project.paymentStatus || null,
                        mostRecentProject: project,
                    })),
            )
            .sort((left, right) =>
                (right.mostRecentProject?.date || '').localeCompare(left.mostRecentProject?.date || ''),
            );
    }, [filteredClientData]);

    const clientStatusDonutData = useMemo(() => {
        const statusCounts = clients.reduce((acc, client) => {
            acc[client.status] = (acc[client.status] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const statusColors: { [key in ClientStatus]?: string } = {
            [ClientStatus.ACTIVE]: '#10b981',
            [ClientStatus.INACTIVE]: '#64748b',
            [ClientStatus.LEAD]: '#3b82f6',
            [ClientStatus.LOST]: '#ef4444',
        };

        return Object.entries(statusCounts).map(([label, value]) => ({
            label,
            value,
            color: statusColors[label as ClientStatus] || '#9ca3af',
        }));
    }, [clients]);

    const newClientsChartData = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
        const data = months.map(month => ({ name: month, count: 0 }));

        clients.forEach(c => {
            const joinDate = new Date(c.since);
            if (joinDate.getFullYear() === currentYear) {
                const monthIndex = joinDate.getMonth();
                data[monthIndex].count += 1;
            }
        });
        return data;
    }, [clients]);

    return {
        clientsWithDues,
        currentMonthEvents,
        clientStatusDonutData,
        newClientsChartData,
    };
};
