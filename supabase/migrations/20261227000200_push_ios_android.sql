begin;

-- Allow Expo push tokens from both iOS and Android devices.
alter table public.push_devices
  drop constraint if exists push_devices_platform_check;
alter table public.push_devices
  add constraint push_devices_platform_check
  check (platform in ('android', 'ios'));

commit;
