import { NavLink } from "react-router-dom";
import logo from "../assets/pinpoint.png";
import homeIcon from "../assets/home.svg";
import profileIcon from "../assets/profileIcon.svg";
import protoIcon from "../assets/protoIcon.svg";
import messagesIcon from  "../assets/messagesIcon.svg";
import techPackIcon from "../assets/techPackIcon.svg";
import aboutIcon from "../assets/aboutIcon.svg";

const links = [
  { to: "/", label: "Home", icon: homeIcon },
  { to: "/profile", label: "Profile", icon: profileIcon},
  { to: "/prototype", label: "Prototype", icon: protoIcon },
  { to: "/messages", label: "Messages", icon: messagesIcon },
  { to: "/techpack", label: "Tech Pack", icon: techPackIcon},
  { to: "/about", label: "About", icon: aboutIcon },
];

export default function NavBar() {
  const baseLinkClass =
    "flex items-center gap-2 rounded-xl px-4 py-3 md:text-lg text-neutral-400 font-inter hover:text-gray-300 md:my-5 transition";

  return (
    <>
      {/* Desktop sidebar — hidden on mobile */}
      <nav className="hidden md:flex h-screen fixed top-0 left-0 bg-white border-r border-gray-200 px-6 pb-6 flex-col gap-4 justify-center">
        <img src={logo} alt="logo" className="mt-5 w-40 mb-6 self-center" />
        <div className="flex flex-col gap-2">
          {links.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `${baseLinkClass} ${isActive ? "bg-[#E4ECFF]" : ""}`
              }
            >
              <img src={icon} className="fill-gray-300 mr-2 size-6" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Mobile bottom nav bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 flex justify-around items-center px-2 py-2">
        {links.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition ${
                isActive ? "text-blue-600" : "text-neutral-400"
              }`
            }
          >
            <img src={icon} className="size-6" />
            <span className="text-[10px]">{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}