import {
  BrowserRouter,
  Route,
  Routes,
} from 'react-router';
import { CellGridContainer, ExplanationContainer, HomeButton } from './components';
import { ResponsiveProvider, RootContextProvider, TtsProvider } from "./context";

const IndexRoute = () => {
  return (
    <>
      {/* <HomeButton /> */}
      <CellGridContainer />
      <ExplanationContainer />
    </>
  );
}
  
export const App = () => {
  return (
    <BrowserRouter>
      <ResponsiveProvider>
        <RootContextProvider>
          <TtsProvider>
            <Routes>
              <Route index element={<IndexRoute />} />
            </Routes>
          </TtsProvider>
        </RootContextProvider>
      </ResponsiveProvider>
    </BrowserRouter>
  );
}
