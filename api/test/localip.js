//During the test the env variable is set to test
process.env.NODE_ENV = 'test';

//Require the dev-dependencies
var server = require('../../sugarizer.js');
var auth = require('../controller/auth');
var chai = require('chai');
var chaiHttp = require('chai-http');
var timestamp = +new Date();

//init server
chai.use(chaiHttp);
chai.should();

var remoteIP = '203.0.113.9';

// Call checkAdminOrLocal for a signup coming from a connection and headers
// and tell if the signup was let through (true) or refused (false)
function signupAllowed(role, connectionIP, headers) {
	var allowed = null;
	var req = {
		body: {
			user: '{"name":"LocalCheck_' + (timestamp.toString()) + '","password":"pokemon","role":"' + role + '"}'
		},
		headers: headers,
		connection: {remoteAddress: connectionIP},
		socket: {remoteAddress: connectionIP}
	};
	var res = {
		status: function() {
			return this;
		},
		send: function() {
			allowed = false;
		}
	};
	auth.checkAdminOrLocal(req, res, function() {
		allowed = true;
	});
	return allowed;
}

function adminSignupAllowed(connectionIP, headers) {
	return signupAllowed('admin', connectionIP, headers);
}

describe('Local admin signup check', function() {

	var created = [];

	before((done) => {

		//delay for db connection for establish
		setTimeout(done, 400);
	});

	describe('direct connection', () => {
		it('it should allow an admin signup from the server itself', () => {
			adminSignupAllowed('127.0.0.1', {}).should.eql(true);
			adminSignupAllowed('::ffff:127.0.0.1', {}).should.eql(true);
			adminSignupAllowed('::1', {}).should.eql(true);
		});

		it('it should refuse an admin signup from another computer', () => {
			adminSignupAllowed(remoteIP, {}).should.eql(false);
		});

		it('it should refuse an admin signup from another computer that sets X-Real-IP', () => {
			adminSignupAllowed(remoteIP, {'x-real-ip': '127.0.0.1'}).should.eql(false);
		});

		it('it should refuse an admin signup from another computer that sets X-Forwarded-For', () => {
			adminSignupAllowed(remoteIP, {'x-forwarded-for': '127.0.0.1'}).should.eql(false);
		});
	});

	describe('behind a proxy on the same machine', () => {
		it('it should allow an admin signup for a client on the server', () => {
			adminSignupAllowed('127.0.0.1', {'x-real-ip': '127.0.0.1'}).should.eql(true);
			adminSignupAllowed('127.0.0.1', {'x-forwarded-for': '127.0.0.1'}).should.eql(true);
		});

		it('it should refuse an admin signup for a remote client given in X-Real-IP', () => {
			adminSignupAllowed('127.0.0.1', {'x-real-ip': remoteIP}).should.eql(false);
		});

		it('it should refuse an admin signup for a remote client given in X-Forwarded-For', () => {
			adminSignupAllowed('127.0.0.1', {'x-forwarded-for': remoteIP}).should.eql(false);
		});

		it('it should use the address added by the proxy, not one sent by the client', () => {
			adminSignupAllowed('127.0.0.1', {'x-forwarded-for': '127.0.0.1, ' + remoteIP}).should.eql(false);
		});
	});

	describe('/POST auth/signup', () => {
		it('it should still create an admin from the server itself', (done) => {
			chai.request(server)
				.post('/auth/signup')
				.send({
					"user": '{"name":"LocalAdmin_' + (timestamp.toString()) + '","password":"pokemon","language":"en","role":"admin"}'
				})
				.end((err, res) => {
					try {
						res.should.have.status(200);
						created.push(res.body._id);
						done();
					} catch (e) {
						done(e);
					}
				});
		});

		it('it should still create a student from any computer', () => {
			signupAllowed('student', remoteIP, {}).should.eql(true);
		});
	});

	after((done) => {
		if (created.length == 0) {
			return done();
		}
		var admin = '{"name":"LocalAdmin_' + (timestamp.toString()) + '","password":"pokemon","role":"admin"}';
		chai.request(server)
			.post('/auth/login')
			.send({
				"user": admin
			})
			.end((err, res) => {
				var login = res.body;
				chai.request(server)
					.delete('/api/v1/users/' + login.user._id)
					.set('x-access-token', login.token)
					.set('x-key', login.user._id)
					.end((err, res) => {
						res.should.have.status(200);
						done();
					});
			});
	});
});
