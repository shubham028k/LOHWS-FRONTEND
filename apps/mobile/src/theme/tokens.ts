export type Theme = {
  background: string;
  surface: string;
  text: string;
  muted: string;
  line: string;
  soft: string;
  primary: string;
  primaryDark: string;
  secondary: string;
  warning: string;
  danger: string;
  successSoft: string;
};

export const lightTheme: Theme = {
  background: '#F3F8FD',
  surface: '#FFFFFF',
  text: '#102747',
  muted: '#5A6F84',
  line: '#DCE9F5',
  soft: '#E8F3FF',
  primary: '#075BC7',
  primaryDark: '#00469F',
  secondary: '#008A66',
  warning: '#E98A00',
  danger: '#C13B4A',
  successSoft: '#DDF6EA'
};

export const darkTheme: Theme = {
  background: '#071426',
  surface: '#10233A',
  text: '#F3F8FD',
  muted: '#A9BCD0',
  line: '#27415D',
  soft: '#173451',
  primary: '#5AA6FF',
  primaryDark: '#287DD9',
  secondary: '#39C79D',
  warning: '#FFB449',
  danger: '#FF7B88',
  successSoft: '#153E36'
};
