import Explore, { getStaticProps as getExploreProps } from './explore'
export default function Notes(props) {
  return <Explore {...props} notesOnly />
}
Notes.culture = true
export const getStaticProps = getExploreProps
