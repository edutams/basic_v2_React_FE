import React from 'react';
import Chart from 'react-apexcharts';
import { useTheme } from '@mui/material/styles';
import { Box, Stack, Typography, Avatar } from '@mui/material';
import DashboardCard from '../DashboardCard';
import PropTypes from 'prop-types';

const ReusablePieChart = ({
  title,
  subtitle,
  series,
  labels,
  colors,
  height = 300,
  width = '100%',
  hideCard = false,
  showLegend = true,
}) => {
  const theme = useTheme();

  const options = {
    chart: {
      type: 'donut',
      fontFamily: "'Plus Jakarta Sans', sans-serif;",
      foreColor: theme.palette.text.secondary,
      toolbar: {
        show: false,
      },
    },
    labels: labels || [],
    colors: colors || [
      theme.palette.primary.main,
      theme.palette.secondary.main,
      theme.palette.error.main,
    ],
    plotOptions: {
      pie: {
        donut: {
          size: '50%',
          background: 'transparent',
        },
      },
    },
    dataLabels: {
      enabled: true,
      formatter: function (val) {
        return val.toFixed(0) + '%';
      },
      style: {
        fontSize: '10px',
        fontWeight: '600',
        // colors: [theme.palette.text.primary],
        colors: ['#ffffff'],
      },
      dropShadow: {
        enabled: false,
      },
    },
    stroke: {
      show: false,
    },
    legend: {
      show: showLegend,
      position: 'right',
      horizontalAlign: 'center',
      floating: false,
      fontSize: '12px',
      fontWeight: '600',
      labels: {
        colors: theme.palette.text.secondary,
      },
      itemMargin: {
        horizontal: 5,
        vertical: 5,
      },
    },
    tooltip: {
      theme: theme.palette.mode,
      fillSeriesColor: false,
    },
  };

  const chartContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: '100%' }}>
      <Chart options={options} series={series} type="donut" height={height} width={width} />
    </Box>
  );

  if (hideCard) {
    return chartContent;
  }

  return (
    <DashboardCard title={title} subtitle={subtitle}>
      <Box>{chartContent}</Box>
    </DashboardCard>
  );
};

ReusablePieChart.propTypes = {
  title: PropTypes.string,
  subtitle: PropTypes.string,
  series: PropTypes.array.isRequired,
  labels: PropTypes.array.isRequired,
  colors: PropTypes.array,
  height: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  hideCard: PropTypes.bool,
  showLegend: PropTypes.bool,
};

export default ReusablePieChart;
