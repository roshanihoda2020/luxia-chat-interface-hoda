import {
  Check,
  ChevronDown,
  CircleHelp,
  LogOut,
  Play,
  RotateCcw,
  Settings,
  Undo2,
  UserRoundCog,
  UserRoundPlus,
} from "lucide-react";
import { toast } from "sonner";
import { useResumeSetupHere } from "@/app/features/core-ux/onboarding/GuidedSetup";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { DemoUserAvatar } from "@/app/features/permissions/demoUserAvatar";

export interface DemoPrototypeUser {
  id: string;
  name: string;
  contextLabel: string;
}

const SUPPORT_UNAVAILABLE_MESSAGE = "Support is currently unavailable.";

interface AccountMenuProps {
  collapsed?: boolean;
  profileName: string;
  profileEmail: string;
  orgRoleLabel: string;
  profileAria: string;
  prototypeUserId?: string;
  prototypeUsers?: DemoPrototypeUser[];
  onPrototypeUserChange?: (userId: string) => void;
  onSettingsClick?: () => void;
  /** Replays the guided setup (shown only when given). */
  onReplaySetup?: () => void;
  onSupportHelpClick?: () => void;
  onLogout?: () => void;
  /** Prototype tools: start a fresh, isolated first-time demo user and, while one is signed in, return to the user from before. */
  prototypeDemo?: { onRestart: () => void; returnName: string | null; onReturn: () => void };
}

export function AccountMenu({
  collapsed = false,
  profileName,
  profileEmail,
  orgRoleLabel,
  profileAria,
  prototypeUserId,
  prototypeUsers,
  onPrototypeUserChange,
  onSettingsClick,
  onReplaySetup,
  onSupportHelpClick,
  onLogout,
  prototypeDemo,
}: AccountMenuProps) {
  const showPrototypeTools = Boolean(prototypeUsers?.length && onPrototypeUserChange);
  const resumeSetupHere = useResumeSetupHere();

  function handleSupportHelp() {
    if (onSupportHelpClick) {
      onSupportHelpClick();
      return;
    }
    toast.message(SUPPORT_UNAVAILABLE_MESSAGE);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${profileName}`}
          className={`group flex w-full min-w-0 items-center rounded-[10px] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)] ${
            collapsed
              ? "justify-center px-0 py-1"
              : "gap-2.5 px-2 py-1.5 hover:bg-[rgba(255,255,255,0.06)]"
          }`}
        >
          {prototypeUserId ? (
            <DemoUserAvatar userId={prototypeUserId} aria-hidden={false} />
          ) : (
            <div
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[8px] text-white luxia-type-caption"
              style={{ background: "var(--luxia-neutral-600)" }}
              aria-hidden
            >
              ?
            </div>
          )}
          {!collapsed ? (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-white luxia-type-profile-secondary leading-tight">
                  {profileName}
                </span>
                <span
                  className="block truncate luxia-type-profile-secondary leading-tight"
                  // ≥4.5:1 on the dark sidebar (small text).
                  style={{ color: "rgba(255,255,255,0.72)" }}
                >
                  {orgRoleLabel}
                </span>
              </span>
              <ChevronDown
                size={16}
                className="flex-shrink-0 text-[rgba(255,255,255,0.45)] transition-colors group-hover:text-[rgba(255,255,255,0.72)]"
                aria-hidden
              />
            </>
          ) : null}
          {collapsed ? <span className="sr-only">{profileAria}</span> : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align={collapsed ? "center" : "start"}
        sideOffset={8}
        className="z-[60] w-[15.5rem] min-w-[15rem] max-w-[min(18rem,calc(100vw-1rem))] p-0"
        data-account-menu=""
      >
        <div
          className="flex items-start gap-2.5 border-b border-[var(--luxia-border-default)] px-3 py-2.5"
          role="presentation"
        >
          {prototypeUserId ? (
            <DemoUserAvatar userId={prototypeUserId} aria-hidden={false} />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="truncate luxia-type-body-dense-strong text-[var(--luxia-text-primary)]">
              {profileName}
            </p>
            {profileEmail ? (
              <p
                className="truncate luxia-type-caption"
                style={{ color: "var(--luxia-text-secondary)" }}
              >
                {profileEmail}
              </p>
            ) : null}
            <p
              className="truncate luxia-type-caption"
              style={{ color: "var(--luxia-text-muted)" }}
            >
              {orgRoleLabel}
            </p>
          </div>
        </div>

        <div className="p-1">
          <DropdownMenuItem onSelect={() => onSettingsClick?.()}>
            <Settings aria-hidden />
            Settings
          </DropdownMenuItem>
          {onReplaySetup && resumeSetupHere ? (
            <DropdownMenuItem onSelect={() => resumeSetupHere()} data-core-ux-resume-setup-menu="">
              <Play aria-hidden />
              Resume guided setup
            </DropdownMenuItem>
          ) : null}
          {onReplaySetup ? (
            <DropdownMenuItem onSelect={() => onReplaySetup()} data-core-ux-replay-setup="">
              <RotateCcw aria-hidden />
              Replay guided setup
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={handleSupportHelp}>
            <CircleHelp aria-hidden />
            Support & Help
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => onLogout?.()}
            data-account-logout=""
            // purple-60 keeps the brand tint and reaches 4.5:1 on the white menu.
            className="text-[var(--luxia-purple-60)] focus:bg-[var(--luxia-opacity-brand-secondary-08)] focus:text-[var(--luxia-purple-60)]"
          >
            <LogOut className="text-[var(--luxia-purple-60)]" aria-hidden />
            Logout
          </DropdownMenuItem>

          {showPrototypeTools ? (
            <>
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuLabel
                className="px-2 py-1 font-['Nunito',sans-serif] text-[11px] font-bold uppercase leading-4 tracking-[0.6px]"
                style={{ color: "#96dbfb" }}
              >
                Prototype tools
              </DropdownMenuLabel>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="cursor-pointer gap-2">
                  <UserRoundCog aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  Switch demo identity
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="z-[70] min-w-[15rem]" data-account-menu="">
                  {prototypeUsers!.map((user) => {
                    const selected = user.id === prototypeUserId;
                    return (
                      <DropdownMenuItem
                        key={user.id}
                        onSelect={() => onPrototypeUserChange!(user.id)}
                        className="gap-2"
                      >
                        <DemoUserAvatar userId={user.id} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{user.name}</span>
                          <span
                            className="block truncate luxia-type-caption"
                            style={{ color: "var(--luxia-text-muted)" }}
                          >
                            {user.contextLabel}
                          </span>
                        </span>
                        {selected ? (
                          <Check size={14} className="ml-auto shrink-0" aria-hidden />
                        ) : null}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              {prototypeDemo ? (
                <DropdownMenuItem onSelect={prototypeDemo.onRestart} className="cursor-pointer" data-core-ux-restart-demo="">
                  <UserRoundPlus aria-hidden />
                  Restart first-time demo
                </DropdownMenuItem>
              ) : null}
              {prototypeDemo?.returnName ? (
                <DropdownMenuItem onSelect={prototypeDemo.onReturn} className="cursor-pointer" data-core-ux-return-user="">
                  <Undo2 aria-hidden />
                  {`Return to ${prototypeDemo.returnName}`}
                </DropdownMenuItem>
              ) : null}
            </>
          ) : null}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
