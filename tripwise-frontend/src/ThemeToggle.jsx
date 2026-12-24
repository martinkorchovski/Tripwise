import {useTheme} from './theme'
import {Icon} from './Visuals'

export default function ThemeToggle({className}){
  const [theme,toggle]=useTheme()
  const dark=theme==='dark'
  return <button type="button" className={'themeToggle '+className} aria-label="Dark mode" aria-pressed={dark}
    title={dark?'Switch to light mode':'Switch to dark mode'} onClick={toggle}><Icon name={dark?'sun':'moon'}/></button>
}