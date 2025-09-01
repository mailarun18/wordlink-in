// Dynamic color generator for bold, vibrant colors
export const generateRandomColors = () => {
  // Generate primary hue (0-360)
  const primaryHue = Math.floor(Math.random() * 360);
  
  // Generate complementary colors with proper spacing
  const secondaryHue = (primaryHue + 120 + Math.random() * 60) % 360;
  const accentHue = (primaryHue + 240 + Math.random() * 60) % 360;
  
  // High saturation and medium-high lightness for bold colors
  const primarySat = 75 + Math.random() * 20; // 75-95%
  const primaryLight = 50 + Math.random() * 20; // 50-70%
  
  const secondarySat = 80 + Math.random() * 15; // 80-95%
  const secondaryLight = 45 + Math.random() * 25; // 45-70%
  
  const accentSat = 70 + Math.random() * 25; // 70-95%
  const accentLight = 55 + Math.random() * 20; // 55-75%
  
  return {
    light: {
      brandStart: `${primaryHue} ${primarySat}% ${primaryLight}%`,
      brandEnd: `${(primaryHue + 30) % 360} ${primarySat + 5}% ${primaryLight + 10}%`,
      primary: `${primaryHue} ${primarySat}% ${primaryLight}%`,
      primaryForeground: '0 0% 100%',
      secondary: `${secondaryHue} ${secondarySat}% ${secondaryLight}%`,
      secondaryForeground: secondaryLight > 60 ? '0 0% 0%' : '0 0% 100%',
      accent: `${accentHue} ${accentSat}% ${accentLight}%`,
      accentForeground: accentLight > 60 ? '0 0% 0%' : '0 0% 100%',
    },
    dark: {
      brandStart: `${primaryHue} ${primarySat}% ${primaryLight + 20}%`,
      brandEnd: `${(primaryHue + 30) % 360} ${primarySat + 5}% ${primaryLight + 30}%`,
      primary: `${primaryHue} ${primarySat}% ${primaryLight + 20}%`,
      primaryForeground: '0 0% 0%',
      secondary: `${secondaryHue} ${secondarySat}% ${secondaryLight + 20}%`,
      secondaryForeground: '0 0% 0%',
      accent: `${accentHue} ${accentSat}% ${accentLight + 15}%`,
      accentForeground: '0 0% 0%',
    }
  };
};

export const applyRandomColors = () => {
  const colors = generateRandomColors();
  const root = document.documentElement;
  
  // Apply light mode colors
  root.style.setProperty('--brand-start', colors.light.brandStart);
  root.style.setProperty('--brand-end', colors.light.brandEnd);
  root.style.setProperty('--primary', colors.light.primary);
  root.style.setProperty('--primary-foreground', colors.light.primaryForeground);
  root.style.setProperty('--secondary', colors.light.secondary);
  root.style.setProperty('--secondary-foreground', colors.light.secondaryForeground);
  root.style.setProperty('--accent', colors.light.accent);
  root.style.setProperty('--accent-foreground', colors.light.accentForeground);
  
  // Apply dark mode colors by updating the dark class
  const darkStyles = `
    .dark {
      --brand-start: ${colors.dark.brandStart};
      --brand-end: ${colors.dark.brandEnd};
      --primary: ${colors.dark.primary};
      --primary-foreground: ${colors.dark.primaryForeground};
      --secondary: ${colors.dark.secondary};
      --secondary-foreground: ${colors.dark.secondaryForeground};
      --accent: ${colors.dark.accent};
      --accent-foreground: ${colors.dark.accentForeground};
    }
  `;
  
  // Remove existing dynamic dark styles and add new ones
  const existingStyle = document.getElementById('dynamic-dark-colors');
  if (existingStyle) {
    existingStyle.remove();
  }
  
  const styleElement = document.createElement('style');
  styleElement.id = 'dynamic-dark-colors';
  styleElement.textContent = darkStyles;
  document.head.appendChild(styleElement);
};