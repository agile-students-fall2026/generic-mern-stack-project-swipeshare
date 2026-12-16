import { Button } from "@/components/ui/button";
import { useGoBack } from "@/lib/navigations";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router";

export const Header = ({ title, showBack = true, showLogout = false }) => {
  const goBack = useGoBack();
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("token");
    navigate("/", { replace: true });
  }

  const columns = showLogout
    ? "grid-cols-[4.5rem_1fr_4.5rem]"
    : "grid-cols-[2.5rem_1fr_2.5rem]";

  return (
    <>
      <header
        className={`sticky top-0 z-10 grid h-14 ${columns} items-center bg-background px-2`}
      >
        {showBack && (
          <Button variant="ghost" size="icon-lg" onClick={goBack}>
            <ArrowLeft />
          </Button>
        )}
        <h1 className="col-start-2 text-center text-lg font-medium">{title}</h1>
        {showLogout && (
          <Button
            size="sm"
            onClick={handleLogout}
            className="col-start-3 justify-self-end bg-[#1f1f1f] text-white hover:bg-[#3a3a3a]"
          >
            Log out
          </Button>
        )}
      </header>
    </>
  );
};
