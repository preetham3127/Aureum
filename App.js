"import \"@/App.css\";
import { BrowserRouter, Routes, Route, Navigate } from \"react-router-dom\";
import { Toaster } from \"@/components/ui/sonner\";
import Layout from \"@/components/Layout\";
import Search from \"@/pages/Search\";
import Analysis from \"@/pages/Analysis\";
import Portfolio from \"@/pages/Portfolio\";
import Settings from \"@/pages/Settings\";

function App() {
  return (
    <div className=\"App\">
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path=\"/\" element={<Search />} />
            <Route path=\"/analysis/:id\" element={<Analysis />} />
            <Route path=\"/portfolio\" element={<Portfolio />} />
            <Route path=\"/settings\" element={<Settings />} />
            <Route path=\"*\" element={<Navigate to=\"/\" replace />} />
          </Routes>
        </Layout>
        <Toaster position=\"top-right\" richColors />
      </BrowserRouter>
    </div>
  );
}

export default App;
"