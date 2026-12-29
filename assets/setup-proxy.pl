#!/usr/bin/perl
# Front the OpenBazaar setup page and LAN channel on port 8790.
#
# ob-node accepts POST /setup/decide only when Origin is absent or exactly
# "http://<Host>". A browser on an HTTPS StartOS address sends
# "https://<Host>", and a reverse proxy can present a Host that does not
# match the browser Origin. Either case is answered with 403, so Approve
# never lands. This proxy sets Origin to http://<Host> when the browser
# sent one. The form's CSRF nonce is still required, so a cross-site POST
# without that nonce is still rejected.
#
# Connections are handled one at a time. The setup page and the LAN channel
# are low traffic, and a single process avoids a fork/reap loop.
use strict;
use warnings;
use IO::Socket::INET;

my $listen = IO::Socket::INET->new(
  LocalAddr => '0.0.0.0',
  LocalPort => 8790,
  Listen    => 64,
  ReuseAddr => 1,
  Proto     => 'tcp',
) or die "setup-proxy: cannot listen on 8790: $!\n";

while (my $client = $listen->accept) {
  eval { relay($client) };
  close $client;
}

sub relay {
  my ($client) = @_;
  $client->autoflush(1);
  my $request = read_http($client) or return;
  $request = rewrite_origin($request);

  my $upstream = IO::Socket::INET->new(
    PeerAddr => '127.0.0.1',
    PeerPort => 8791,
    Proto    => 'tcp',
    Timeout  => 15,
  ) or return;
  $upstream->autoflush(1);
  write_all($upstream, $request) or return;

  my $response = read_until_eof($upstream);
  write_all($client, $response) if defined $response;
  close $upstream;
}

sub read_http {
  my ($sock) = @_;
  my $buf = '';
  while ($buf !~ /\r\n\r\n/) {
    my $n = $sock->sysread(my $chunk, 4096);
    return undef if !$n;
    $buf .= $chunk;
    return undef if length($buf) > 256 * 1024;
  }
  my ($head, $rest) = split /\r\n\r\n/, $buf, 2;
  $rest = '' if !defined $rest;
  my $length = 0;
  if ($head =~ /^Content-Length:\s*(\d+)\s*$/mi) {
    $length = $1;
  }
  return undef if $length > 256 * 1024;
  while (length($rest) < $length) {
    my $n = $sock->sysread(my $chunk, $length - length($rest));
    return undef if !$n;
    $rest .= $chunk;
  }
  return $head . "\r\n\r\n" . $rest;
}

sub rewrite_origin {
  my ($request) = @_;
  my ($head, $body) = split /\r\n\r\n/, $request, 2;
  $body = '' if !defined $body;
  my @lines = split /\r\n/, $head, -1;
  my $host = '';
  for my $line (@lines) {
    $host = $1 if $line =~ /^Host:\s*(.+?)\s*$/i;
  }
  return $request if $host eq '';
  my $seen = 0;
  for my $line (@lines) {
    if ($line =~ /^Origin:/i) {
      $line = "Origin: http://$host";
      $seen = 1;
    }
  }
  return $request if !$seen;
  return join("\r\n", @lines) . "\r\n\r\n" . $body;
}

sub read_until_eof {
  my ($sock) = @_;
  my $buf = '';
  while (1) {
    my $n = $sock->sysread(my $chunk, 8192);
    return undef if !defined $n;
    last if $n == 0;
    $buf .= $chunk;
    return undef if length($buf) > 2 * 1024 * 1024;
  }
  return $buf;
}

sub write_all {
  my ($sock, $data) = @_;
  my $offset = 0;
  my $length = length($data);
  while ($offset < $length) {
    my $n = $sock->syswrite($data, $length - $offset, $offset);
    return 0 if !defined $n || $n == 0;
    $offset += $n;
  }
  return 1;
}
