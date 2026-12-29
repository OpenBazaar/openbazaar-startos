#!/usr/bin/perl
# Front the setup page and the paired-device LAN channel on port 8790.
#
# The node listens on 127.0.0.1:8791. Both surfaces are one HTTP
# request and one response per connection. POST /lan is a binary body.
#
# Approve is accepted by ob-node only when Origin is absent or exactly
# http://<Host>. The setup page sends Referrer-Policy: no-referrer, and
# browsers then send Origin: null on that form POST. A same-origin HTTPS
# address sends Origin: https://<Host>. This proxy rewrites only those
# same-origin cases to http://<Host>. Any other Origin is forwarded
# unchanged, and the node rejects it. The form CSRF nonce is still required.
use strict;
use warnings;
use IO::Socket::INET;
use POSIX qw(:sys_wait_h);

my $listen_port = 8790;
my $upstream_port = 8791;
my $max_children = 32;
my $max_request = 128 * 1024;
my $request_timeout = 10;
my $io_timeout = 30;

my $listen = IO::Socket::INET->new(
  LocalAddr => '0.0.0.0',
  LocalPort => $listen_port,
  Listen    => 64,
  ReuseAddr => 1,
  Proto     => 'tcp',
) or die "setup-proxy: cannot listen on $listen_port: $!\n";

my $children = 0;
$SIG{CHLD} = sub {
  while (waitpid(-1, WNOHANG) > 0) {
    $children-- if $children > 0;
  }
};

while (1) {
  my $client = $listen->accept;
  if (!$client) {
    next if $!{EINTR};
    next;
  }
  if ($children >= $max_children) {
    close $client;
    next;
  }
  my $pid = fork();
  if (!defined $pid) {
    close $client;
    next;
  }
  if ($pid == 0) {
    $SIG{CHLD} = 'DEFAULT';
    eval { relay($client) };
    close $client;
    exit 0;
  }
  $children++;
  close $client;
}

sub relay {
  my ($client) = @_;
  $client->autoflush(1);
  my $request = read_request($client) or return;
  $request = rewrite_decide_origin($request);

  my $upstream = IO::Socket::INET->new(
    PeerAddr => '127.0.0.1',
    PeerPort => $upstream_port,
    Proto    => 'tcp',
    Timeout  => 5,
  ) or return;
  $upstream->autoflush(1);
  write_all($upstream, $request) or return;
  copy_until_eof($upstream, $client);
  close $upstream;
}

sub read_request {
  my ($sock) = @_;
  my $buf = '';
  my $deadline = time() + $request_timeout;
  while ($buf !~ /\r\n\r\n/) {
    return undef if time() > $deadline;
    my $n = read_some($sock, my $chunk, 4096, $deadline - time());
    return undef if !$n;
    $buf .= $chunk;
    return undef if length($buf) > $max_request;
  }
  my ($head, $rest) = split /\r\n\r\n/, $buf, 2;
  $rest = '' if !defined $rest;
  my $length = 0;
  my $seen_length = 0;
  for my $line (split /\r\n/, $head) {
    if ($line =~ /^Content-Length:\s*(\d+)\s*$/i) {
      return undef if $seen_length;
      $length = $1;
      $seen_length = 1;
    }
    return undef if $line =~ /^Transfer-Encoding:/i;
  }
  return undef if $length > $max_request || length($head) + 4 + $length > $max_request;
  while (length($rest) < $length) {
    return undef if time() > $deadline;
    my $need = $length - length($rest);
    my $n = read_some($sock, my $chunk, $need, $deadline - time());
    return undef if !$n;
    $rest .= $chunk;
  }
  return $head . "\r\n\r\n" . substr($rest, 0, $length);
}

sub read_some {
  my ($sock, undef, $len, $timeout) = @_;
  return 0 if $timeout <= 0;
  my $rin = '';
  vec($rin, fileno($sock), 1) = 1;
  my $ready = select($rin, undef, undef, $timeout);
  return 0 if !$ready;
  my $n = sysread($sock, $_[1], $len);
  return 0 if !$n;
  return $n;
}

sub rewrite_decide_origin {
  my ($request) = @_;
  my ($head, $body) = split /\r\n\r\n/, $request, 2;
  $body = '' if !defined $body;
  my @lines = split /\r\n/, $head, -1;
  return $request if !@lines || $lines[0] !~ m{^POST /setup/decide HTTP/1\.[01]$};

  my ($host, $origin, $site) = ('', undef, '');
  my ($hosts, $origins, $sites) = (0, 0, 0);
  for my $line (@lines) {
    if ($line =~ /^Host:\s*(.*?)\s*$/i) { $host = $1; $hosts++ }
    if ($line =~ /^Origin:\s*(.*?)\s*$/i) { $origin = $1; $origins++ }
    if ($line =~ /^Sec-Fetch-Site:\s*(.*?)\s*$/i) { $site = lc $1; $sites++ }
  }
  return $request if $hosts != 1 || $origins > 1 || $sites > 1 || $host eq '';
  return $request if !defined $origin;

  my $same_http = $origin eq "http://$host";
  my $same_https = $origin eq "https://$host";
  my $same_null = $origin eq 'null' && $site eq 'same-origin';
  return $request if $same_http || !($same_https || $same_null);

  for my $line (@lines) {
    $line = "Origin: http://$host" if $line =~ /^Origin:/i;
  }
  return join("\r\n", @lines) . "\r\n\r\n" . $body;
}

sub copy_until_eof {
  my ($from, $to) = @_;
  my $deadline = time() + $io_timeout;
  while (1) {
    my $left = $deadline - time();
    return if $left <= 0;
    my $n = read_some($from, my $chunk, 8192, $left);
    return if !$n;
    write_all($to, $chunk) or return;
    $deadline = time() + $io_timeout;
  }
}

sub write_all {
  my ($sock, $data) = @_;
  my $offset = 0;
  my $length = length($data);
  while ($offset < $length) {
    my $n = syswrite($sock, $data, $length - $offset, $offset);
    return 0 if !defined $n || $n == 0;
    $offset += $n;
  }
  return 1;
}
